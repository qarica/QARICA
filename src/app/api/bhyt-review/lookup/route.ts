import { NextResponse } from "next/server";
import { applyFindingFilters, clean, FINDING_SELECT, vnToday } from "@/lib/bhyt-review";
import { equivToPl1, nameKey } from "@/lib/bhyt-review-engine";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { summarizeTender } from "@/lib/bhyt-vtyt-tender";
import { CATALOG_SELECT, catalogToTenderItem } from "@/lib/bhyt-vtyt-catalog";

// Tra cứu nhanh, CHỈ ĐỌC (bhyt_review.view): không ghi dữ liệu nghiệp vụ nào. Một ô tìm duy nhất, tìm đồng thời trong
// danh mục kỹ thuật (khoa nào được duyệt), quy tắc ICD, thư viện chuyên đề và các ca đã ghi trong sổ.
// Riêng khi tra theo mã người bệnh/mã ca và có kết quả, ghi một dòng nhật ký truy vết (ai tra mã nào, lúc nào) — không ghi nội dung.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const q = clean(new URL(request.url).searchParams.get("q")).slice(0, 80);
  if (q.length < 2) return NextResponse.json({ ok: true, q, techniques: [], rules: [], topics: [], findings: [], vtyt: [] });
  const org = ctx.organizationId;
  const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`;
  const key = nameKey(q);

  const [techRes, ruleCodeRes, ruleNameRes, topicRes, findRes, vtytRes] = await Promise.all([
    ctx.admin.from("technique_catalog_items").select("id,code,name,group_name").eq("organization_id", org).eq("is_active", true).or(`code.ilike.${needle},name.ilike.${needle}`).order("code").limit(8),
    ctx.admin.from("bhyt_review_rules").select("item_code,item_name,rule_type,icd_prefix,note,basis").eq("organization_id", org).ilike("item_code", needle).limit(40),
    key.length >= 3 ? ctx.admin.from("bhyt_review_rules").select("item_code,item_name,rule_type,icd_prefix,note,basis").eq("organization_id", org).like("item_name_key", `%${key.replace(/[%_\\]/g, " ")}%`).limit(40) : Promise.resolve({ data: [] as any[] }),
    ctx.admin.from("bhyt_review_topics").select("code,name,group_name,error_type,min_interval_days,legal_basis,payment_basis,deduction_reason").eq("organization_id", org).eq("is_active", true).or(`name.ilike.${needle},code.ilike.${needle}`).limit(6),
    applyFindingFilters(ctx.admin.from("bhyt_review_findings").select((ctx.scope.all ? FINDING_SELECT : FINDING_SELECT.replace(",source_file", "")) + ",source,rule_code,item_code,item_name"), org, new URLSearchParams(), vnToday(), ctx.scope).or(`case_ref.ilike.${needle},patient_code.ilike.${needle},item_code.ilike.${needle}`).order("review_date", { ascending: false }).limit(20),
    ctx.admin.from("bhyt_vtyt_catalog").select(CATALOG_SELECT).eq("organization_id", org).or(`ma_vat_tu.ilike.${needle},ten_vat_tu.ilike.${needle},ma_hieu.ilike.${needle}`).order("ma_vat_tu").order("tu_ngay", { ascending: false }).limit(40),
  ]);
  for (const r of [techRes, ruleCodeRes, ruleNameRes, topicRes, findRes, vtytRes] as any[]) if (r.error) return NextResponse.json({ error: r.error.message }, { status: 400 });

  // Khoa được duyệt cho từng kỹ thuật tìm thấy + giá trần theo NQ (qua mã tương đương) nếu có.
  const techniques: any[] = [];
  const techIds = ((techRes.data ?? []) as any[]).map((t) => t.id);
  const approvals = techIds.length ? await ctx.admin.from("technique_department_approvals").select("technique_id,department_id,status").eq("organization_id", org).in("technique_id", techIds).in("status", ["APPROVED", "PROPOSED"]) : { data: [] as any[] };
  const deptIds = [...new Set(((approvals.data ?? []) as any[]).map((a) => a.department_id))];
  const deptName = new Map<string, string>();
  if (deptIds.length) { const { data } = await ctx.admin.from("departments").select("id,name").eq("organization_id", org).in("id", deptIds); for (const d of (data ?? []) as any[]) deptName.set(d.id, d.name); }
  const price = new Map<string, number>();
  const codes = ((techRes.data ?? []) as any[]).map((t) => String(t.code));
  if (codes.length) {
    const { data: his } = await ctx.admin.from("technique_source_records").select("code,ref_code").eq("organization_id", org).eq("source", "HIS").in("ref_code", codes);
    const equiv = [...new Set([...(((his ?? []) as any[]).map((h) => String(h.code))), ...codes])];
    const { data: nq } = await ctx.admin.from("technique_source_records").select("code,price_bhyt").eq("organization_id", org).eq("source", "NQ_PRICE").in("code", equiv);
    for (const n of (nq ?? []) as any[]) if (n.price_bhyt !== null) for (const t of (techRes.data ?? []) as any[]) { const pl1 = equivToPl1(String(n.code)); if (String(n.code).toLowerCase() === String(t.code).toLowerCase() || pl1?.toLowerCase() === String(t.code).toLowerCase()) price.set(t.id, Number(n.price_bhyt)); }
  }
  for (const t of (techRes.data ?? []) as any[]) {
    const own = ((approvals.data ?? []) as any[]).filter((a) => a.technique_id === t.id);
    techniques.push({ code: t.code, name: t.name, group_name: t.group_name, price_bhyt: price.get(t.id) ?? null, approved: own.filter((a) => a.status === "APPROVED").map((a) => deptName.get(a.department_id) ?? "—").sort(), proposed: own.filter((a) => a.status === "PROPOSED").map((a) => deptName.get(a.department_id) ?? "—").sort() });
  }
  const seen = new Set<string>();
  const rules = [...((ruleCodeRes.data ?? []) as any[]), ...((ruleNameRes.data ?? []) as any[])].filter((r) => { const k = `${r.item_code}|${r.item_name}|${r.rule_type}|${r.icd_prefix}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 40);

  const findings = (findRes.data ?? []) as any[];
  const byPerson = findings.filter((f) => String(f.patient_code ?? "").toLowerCase() === q.toLowerCase() || String(f.case_ref).toLowerCase() === q.toLowerCase());
  if (byPerson.length) await bhytAudit(ctx.admin, ctx.user.id, org, "BHYT_REVIEW_LOOKUP", null, { query: q, matches: byPerson.length }, "Tra cứu ca theo mã người bệnh/mã ca (chỉ đọc).");
  const today = vnToday();
  const vtyt = ((vtytRes.data ?? []) as any[]).map((r) => summarizeTender(catalogToTenderItem(r), today));
  return NextResponse.json({ ok: true, q, techniques, rules, topics: topicRes.data ?? [], findings, vtyt });
}
