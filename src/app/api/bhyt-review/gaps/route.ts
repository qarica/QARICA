import { NextResponse } from "next/server";
import { clean, vnToday } from "@/lib/bhyt-review";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { nameKey } from "@/lib/bhyt-review-engine";
import { codeKey } from "@/lib/bhyt-pay-sheet";
import { drugCatalogList } from "@/lib/bhyt-pay-conditions";
import { attachDrugIcd } from "@/lib/bhyt-drug-catalog-server";
import { loadTechniqueIcd } from "@/lib/technique-icd-server";
import { tenderStatus } from "@/lib/bhyt-vtyt-tender";
import { icdHintsForTech } from "@/lib/bhyt-icd-guidance";
import { drugIcdCoverage } from "@/lib/bhyt-lab-drug-rules";
import { matchDvktPayConditions } from "@/lib/bhyt-pay-conditions";

const PAGE_SIZE = 50;

// "Chỗ còn thiếu căn cứ" (CHỈ ĐỌC, bhyt_review.view): mục mà phiếu điều kiện thanh toán sẽ báo "Chưa có căn cứ", để KHTH bổ sung quy tắc.
// (1) Kỹ thuật đã được duyệt cho khoa nhưng bộ quy tắc ICD của bệnh viện chưa có dòng nào (theo mã, tên, hoặc mã/tên HIS ánh xạ về kỹ thuật);
//     xếp trước kỹ thuật đã có dòng trong sổ rà soát, rồi phẫu thuật, thủ thuật. Trang đang xem được đối chiếu lại bằng cách đọc ICD đầy đủ
//     (gồm mã tương đương), mục nào thật ra đã có quy tắc thì bỏ khỏi trang và báo số lượng.
// (2) Thuốc có ghi chú điều kiện thanh toán (hoặc dấu *) nhưng chưa có mẫu ICD.  (3) VTYT thầu chưa gắn mã kỹ thuật nào.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const q = clean(sp.get("q")).slice(0, 80);
  const group = clean(sp.get("group")).slice(0, 200);
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const org = ctx.organizationId;
  try {
    const [items, approvals, rules, his, findings, drugRows, vtyt] = await Promise.all([
      fetchAllRows<any>("danh mục kỹ thuật", (x, y) => ctx.admin.from("technique_catalog_items").select("id,code,name,group_name,technique_class").eq("organization_id", org).eq("is_active", true).order("id").range(x, y)),
      fetchAllRows<any>("phê duyệt kỹ thuật", (x, y) => ctx.admin.from("technique_department_approvals").select("id,technique_id").eq("organization_id", org).eq("status", "APPROVED").order("id").range(x, y)),
      fetchAllRows<any>("quy tắc ICD", (x, y) => ctx.admin.from("bhyt_review_rules").select("id,item_code,item_name_key").eq("organization_id", org).order("id").range(x, y)),
      fetchAllRows<any>("mã HIS", (x, y) => ctx.admin.from("technique_source_records").select("id,code,name,ref_code").eq("organization_id", org).eq("source", "HIS").order("id").range(x, y)),
      fetchAllRows<any>("sổ rà soát", (x, y) => ctx.admin.from("bhyt_review_findings").select("id,item_code").eq("organization_id", org).order("id").range(x, y)),
      fetchAllRows<any>("danh mục thuốc", (x, y) => ctx.admin.from("bhyt_reference_items").select("id,code,name,attrs").eq("organization_id", org).eq("kind", "DRUG_CATALOG").order("id").range(x, y)),
      fetchAllRows<any>("danh mục VTYT thầu", (x, y) => ctx.admin.from("bhyt_vtyt_catalog").select("id,ma_vat_tu,ten_vat_tu,dvkt_codes,tu_ngay,den_ngay").eq("organization_id", org).order("id").range(x, y)),
    ]);

    // (1) Kỹ thuật đã duyệt chưa có quy tắc ICD.
    const approvedIds = new Set(approvals.map((a) => a.technique_id));
    const ruleCodes = new Set(rules.map((r) => codeKey(String(r.item_code ?? ""))).filter(Boolean));
    const ruleKeys = new Set(rules.map((r) => String(r.item_name_key ?? "")).filter(Boolean));
    const hisOf = new Map<string, { code: string; name: string }[]>();
    for (const h of his) { const k = codeKey(String(h.ref_code)); const l = hisOf.get(k) ?? []; l.push({ code: String(h.code), name: String(h.name ?? "") }); hisOf.set(k, l); }
    const seen = new Map<string, number>();
    for (const f of findings) { const k = codeKey(String(f.item_code ?? "")); if (k) seen.set(k, (seen.get(k) ?? 0) + 1); }
    const covered = (t: any) => {
      const k = codeKey(String(t.code));
      if (ruleCodes.has(k) || ruleKeys.has(nameKey(String(t.name ?? "")))) return true;
      if ((hisOf.get(k) ?? []).some((h) => ruleCodes.has(codeKey(h.code)) || ruleKeys.has(nameKey(h.name)))) return true;
      // ICD gợi ý trong file của phòng (còn dùng được) cũng là căn cứ.
      const names = [t.name, ...(hisOf.get(k) ?? []).map((h) => h.name)];
      return icdHintsForTech(names, matchDvktPayConditions(names, t.code)).some((h) => h.usable && h.icd.length);
    };
    const usedLines = (t: any) => seen.get(codeKey(String(t.code))) ?? (hisOf.get(codeKey(String(t.code))) ?? []).reduce((s, h) => s + (seen.get(codeKey(h.code)) ?? 0), 0);
    const classRank = (c: string | null) => (/ph[aẫ]u thu[aậ]t|^P/i.test(c ?? "") ? 0 : /th[uủ] thu[aậ]t|^T/i.test(c ?? "") ? 1 : 2);
    const approved = items.filter((t) => approvedIds.has(t.id));
    const missingAll = approved.filter((t) => !covered(t)).map((t) => ({ id: t.id as string, code: String(t.code), name: String(t.name ?? ""), group_name: (t.group_name as string | null) ?? null, technique_class: (t.technique_class as string | null) ?? null, lines: usedLines(t) }));
    const byGroup = new Map<string, number>();
    for (const t of missingAll) byGroup.set(t.group_name ?? "Chưa xếp nhóm", (byGroup.get(t.group_name ?? "Chưa xếp nhóm") ?? 0) + 1);
    const needle = q.toLowerCase();
    const missing = missingAll
      .filter((t) => (!group || (t.group_name ?? "Chưa xếp nhóm") === group) && (!needle || t.code.toLowerCase().includes(needle) || t.name.toLowerCase().includes(needle)))
      .sort((a, b) => (b.lines - a.lines) || (classRank(a.technique_class) - classRank(b.technique_class)) || a.code.localeCompare(b.code));
    const pageRows = missing.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    // Đối chiếu lại trang đang xem bằng cách đọc ICD đầy đủ (mã tương đương, mã HIS): bỏ những mục thật ra đã có quy tắc.
    const icd = await loadTechniqueIcd(ctx.admin, org, pageRows.map((t) => ({ key: t.id, codes: [t.code], names: [t.name] })), new Map(pageRows.map((t) => [t.id, t.code])));
    const techniques = pageRows.filter((t) => { const r = icd.get(t.id); return !r || (!r.allow.length && !r.deny.length); });

    // (2) Thuốc có điều kiện thanh toán nhưng chưa có mẫu ICD.
    // Ghi chú không nói về bệnh (chỉ trạm y tế xã/phòng khám đa khoa, chỉ hạng bệnh viện, chỉ tỷ lệ thanh toán, chỉ tên được thanh toán): không tính là thuốc có điều kiện theo bệnh.
    const withCond = drugCatalogList(drugRows as any[], "").filter((d) => d.star || (d.routes.some((r) => r.hits.length) && drugIcdCoverage(d) !== "NOT_APPLICABLE"));
    const drugIcd = await attachDrugIcd(ctx.admin, org, withCond);
    if (drugIcd.error) throw new Error(drugIcd.error);
    // "Đã có" = Rà soát và Kiểm một ca thật sự kiểm (quy tắc ICD của bệnh viện, quy tắc thuốc viết riêng hoặc theo ghi chú TT 20, thuốc YHCT). Gợi ý ICD chỉ hiện ở Tra cứu thì chưa tính.
    const drugs = drugIcd.data.filter((d) => !d.icd_allow.length && !d.icd_deny.length && drugIcdCoverage(d) !== "RULE")
      .map((d) => ({ code: d.code, active: d.active, brands: d.brands, star: d.star, conditions: d.routes.reduce((s, r) => s + r.hits.length, 0) }));

    // (3) VTYT thầu còn hiệu lực chưa gắn mã kỹ thuật nào: không biết đi kèm kỹ thuật nào để kiểm "thanh toán riêng".
    const today = vnToday();
    const vtytActive = vtyt.filter((v) => tenderStatus({ valid_from: v.tu_ngay ?? null, valid_to: v.den_ngay ?? null }, today) !== "EXPIRED");
    const vtytNoLink = vtytActive.filter((v) => !Array.isArray(v.dvkt_codes) || !v.dvkt_codes.length).map((v) => ({ code: String(v.ma_vat_tu), name: (v.ten_vat_tu as string | null) ?? null }));

    return NextResponse.json({
      ok: true,
      techniques: { approved: approved.length, missing: missingAll.length, filtered: missing.length, page, pageSize: PAGE_SIZE, dropped: pageRows.length - techniques.length, rows: techniques,
        groups: [...byGroup.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count) },
      drugs: { with_condition: withCond.length, missing: drugs.length, rows: drugs },
      vtyt: { active: vtytActive.length, missing: vtytNoLink.length, rows: vtytNoLink },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Không đọc được dữ liệu." }, { status: 400 });
  }
}
