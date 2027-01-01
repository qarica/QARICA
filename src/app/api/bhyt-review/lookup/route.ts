import { NextResponse } from "next/server";
import { applyFindingFilters, clean, FINDING_SELECT, vnToday } from "@/lib/bhyt-review";
import { equivToPl1, icdMatches, nameKey } from "@/lib/bhyt-review-engine";
import { fetchAllRows } from "@/lib/bhyt-async";
import { dm3Match, isRobotSurgery } from "@/lib/bhyt-payment-condition-rules";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { summarizeTender } from "@/lib/bhyt-vtyt-tender";
import { CATALOG_SELECT, catalogToTenderItem } from "@/lib/bhyt-vtyt-catalog";
import { loadTechniqueIcd } from "@/lib/technique-icd-server";
import { loadCompanionVtyt } from "@/lib/bhyt-vtyt-companions-server";
import { drugLookup, matchDvktPayConditions, searchDrugPayConditions } from "@/lib/bhyt-pay-conditions";
import { toDvktPayView } from "@/lib/bhyt-pay-conditions-meta";
import { attachDrugIcd } from "@/lib/bhyt-drug-catalog-server";
import { icdHintsForDrug, icdHintsForTech } from "@/lib/bhyt-icd-guidance";
import { pl1CodesForQuery } from "@/lib/technique-code-search-server";
import { shortNamePl1Codes, techniqueVariants, withOpenMark } from "@/lib/technique-shortname-server";
import { qtktSummariesFor } from "@/lib/technique-qtkt-summary";

// Tra cứu nhanh, CHỈ ĐỌC (bhyt_review.view): không ghi dữ liệu nghiệp vụ nào. Một ô tìm duy nhất, tìm đồng thời trong
// danh mục kỹ thuật (khoa nào được duyệt), quy tắc ICD và các ca đã ghi trong sổ.
// Riêng khi tra theo mã người bệnh/mã ca và có kết quả, ghi một dòng nhật ký truy vết (ai tra mã nào, lúc nào) — không ghi nội dung.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const q = clean(new URL(request.url).searchParams.get("q")).slice(0, 80);
  if (q.length < 2) return NextResponse.json({ ok: true, q, techniques: [], rules: [], findings: [], vtyt: [], icd: null, drugs: [], drug_conditions: [] });
  const org = ctx.organizationId;
  const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`;
  const key = nameKey(q);

  const [techRes, ruleCodeRes, ruleNameRes, findRes, vtytRes, drugRes] = await Promise.all([
    ctx.admin.from("technique_catalog_items").select("id,code,name,group_name").eq("organization_id", org).eq("is_active", true).or(`code.ilike.${needle},name.ilike.${needle}`).order("code").limit(8),
    ctx.admin.from("bhyt_review_rules").select("item_code,item_name,rule_type,icd_prefix,note,basis").eq("organization_id", org).ilike("item_code", needle).limit(40),
    key.length >= 3 ? ctx.admin.from("bhyt_review_rules").select("item_code,item_name,rule_type,icd_prefix,note,basis").eq("organization_id", org).like("item_name_key", `%${key.replace(/[%_\\]/g, " ")}%`).limit(40) : Promise.resolve({ data: [] as any[] }),
    applyFindingFilters(ctx.admin.from("bhyt_review_findings").select((ctx.scope.all ? FINDING_SELECT : FINDING_SELECT.replace(",source_file", "")) + ",source,rule_code,item_code,item_name"), org, new URLSearchParams(), vnToday(), ctx.scope).or(`case_ref.ilike.${needle},patient_code.ilike.${needle},item_code.ilike.${needle}`).order("review_date", { ascending: false }).limit(20),
    ctx.admin.from("bhyt_vtyt_catalog").select(CATALOG_SELECT).eq("organization_id", org).or(`ma_vat_tu.ilike.${needle},ten_vat_tu.ilike.${needle},ma_hieu.ilike.${needle}`).order("ma_vat_tu").order("tu_ngay", { ascending: false }).limit(40),
    // Danh mục thuốc của cơ sở (682 dòng): đọc cả danh mục rồi lọc theo mã, hoạt chất, tên thuốc, tên HIS trong các biến thể thầu.
    q.length >= 3 ? ctx.admin.from("bhyt_reference_items").select("code,name,attrs").eq("organization_id", org).eq("kind", "DRUG_CATALOG").limit(5000) : Promise.resolve({ data: [] as any[], error: null }),
  ]);
  for (const r of [techRes, ruleCodeRes, ruleNameRes, findRes, vtytRes, drugRes] as any[]) if (r.error) return NextResponse.json({ error: r.error.message }, { status: 400 });

  // Khoa được duyệt cho từng kỹ thuật tìm thấy + giá trần theo NQ (qua mã tương đương) nếu có.
  const techniques: any[] = [];
  // Gõ mã đầy đủ (mã tương đương 02.0085.1778 hoặc mã HIS) cũng ra kỹ thuật: danh mục chỉ lưu mã PL1 (2.85).
  const viaCodes = await pl1CodesForQuery(ctx.admin, org, q);
  // Tên vắn tắt như tường trình ("PTNS cắt RT", "mổ KHX cổ xương đùi"): so cả tên danh mục và tên dịch vụ trên HIS, đã mở rộng chữ viết tắt.
  const shortHits = await shortNamePl1Codes(ctx.admin, org, q, 8);
  const viaOf = new Map(shortHits.filter((h) => h.via).map((h) => [h.code, h.via as string] as [string, string]));
  const extraCodes = [...new Set([...viaCodes, ...shortHits.map((h) => h.code)])];
  if (extraCodes.length) {
    const { data: extra } = await ctx.admin.from("technique_catalog_items").select("id,code,name,group_name").eq("organization_id", org).eq("is_active", true).in("code", extraCodes).limit(20);
    const rank = new Map(extraCodes.map((c, i) => [c, i] as [string, number]));
    const sortedExtra = ((extra ?? []) as any[]).sort((a, b) => (rank.get(String(a.code)) ?? 99) - (rank.get(String(b.code)) ?? 99));
    const have = new Set(((techRes.data ?? []) as any[]).map((t) => t.id));
    // Mã gõ đúng và khớp tên vắn tắt xếp trước; kết quả tìm chữ liền mạch xếp sau.
    (techRes as { data: any[] | null }).data = [...sortedExtra.filter((t) => !have.has(t.id)), ...((techRes.data ?? []) as any[])].slice(0, 8);
  }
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
  // 5 điều kiện thanh toán của từng kỹ thuật (TT 35/2016 Điều 3, đã sửa bởi TT 39/2024): mã tương đương theo danh mục mã dùng chung,
  // giá BHYT của từng mã, quy tắc ICD, bắt buộc ghi mã máy, dữ liệu hồ sơ hành nghề. Chỉ đọc.
  const sharedRes = codes.length ? await ctx.admin.from("technique_shared_codes").select("ma_dich_vu,equiv_code,pl1_code,name_price").in("pl1_code", codes).limit(200) : { data: [] as any[], error: null };
  const equivOf = new Map<string, { code: string; name: string | null }[]>();
  for (const r of (sharedRes.data ?? []) as any[]) { const k = String(r.pl1_code); const c = String(r.equiv_code || r.ma_dich_vu); const list = equivOf.get(k) ?? []; if (!list.some((x) => x.code === c)) list.push({ code: c, name: r.name_price ?? null }); equivOf.set(k, list); }
  const allEquiv = [...new Set([...equivOf.values()].flat().map((e) => e.code))];
  const techNameKeys = [...new Set(((techRes.data ?? []) as any[]).map((t) => nameKey(String(t.name))).filter(Boolean))];
  const [eqPrice, eqRequired, eqRules, eqNameRules, credCount] = await Promise.all([
    allEquiv.length ? ctx.admin.from("technique_source_records").select("code,price_bhyt").eq("organization_id", org).eq("source", "NQ_PRICE").in("code", allEquiv) : Promise.resolve({ data: [] as any[] }),
    allEquiv.length ? ctx.admin.from("bhyt_reference_items").select("code").eq("organization_id", org).eq("kind", "EQUIP_REQUIRED").in("code", allEquiv) : Promise.resolve({ data: [] as any[] }),
    allEquiv.length ? ctx.admin.from("bhyt_review_rules").select("item_code,rule_type").eq("organization_id", org).in("item_code", allEquiv).limit(1000) : Promise.resolve({ data: [] as any[] }),
    techNameKeys.length ? ctx.admin.from("bhyt_review_rules").select("item_name_key,rule_type").eq("organization_id", org).in("item_name_key", techNameKeys).limit(1000) : Promise.resolve({ data: [] as any[] }),
    ctx.admin.from("practitioner_credentials").select("id", { count: "exact", head: true }).eq("organization_id", org),
  ]);
  const eqPriceOf = new Map<string, number | null>(((eqPrice.data ?? []) as any[]).map((r) => [String(r.code), r.price_bhyt === null ? null : Number(r.price_bhyt)] as [string, number | null]));
  const requiredSet = new Set(((eqRequired.data ?? []) as any[]).map((r) => String(r.code)));
  const credentials = (credCount as any).count ?? 0;
  // Phiếu điều kiện: danh sách ICD chỉ định / chống chỉ định (cùng nguồn với Danh mục kỹ thuật) và VTYT thanh toán riêng đi kèm.
  const techList = (techRes.data ?? []) as any[];
  const icdOf = await loadTechniqueIcd(ctx.admin, org, techList.map((t) => ({ key: t.id, codes: (equivOf.get(String(t.code)) ?? []).map((e) => e.code), names: [String(t.name), ...(equivOf.get(String(t.code)) ?? []).map((e) => e.name ?? "")] })), new Map(techList.map((t) => [t.id, String(t.code)])));
  const companionsOf = await loadCompanionVtyt(ctx.admin, org, techList.map((t) => ({ key: t.id, codes: [String(t.code), ...(equivOf.get(String(t.code)) ?? []).map((e) => e.code)] })), vnToday());
  // DVKT gần giống (cùng việc làm, khác cách làm/mức độ) để người nhập tính tiền thấy chỗ dễ nhầm trước khi chọn.
  const variantsOf = await techniqueVariants(ctx.admin, org, ((techRes.data ?? []) as any[]).map((t) => ({ code: String(t.code), name: String(t.name) })));
  for (const t of (techRes.data ?? []) as any[]) {
    const own = ((approvals.data ?? []) as any[]).filter((a) => a.technique_id === t.id);
    const equivs = (equivOf.get(String(t.code)) ?? []).map((e) => ({ ...e, price_bhyt: eqPriceOf.get(e.code) ?? null, needs_device: requiredSet.has(e.code) }));
    const eqSet = new Set(equivs.map((e) => e.code));
    const nk = nameKey(String(t.name));
    const ruleRows = [...((eqRules.data ?? []) as any[]).filter((r) => eqSet.has(String(r.item_code))), ...((eqNameRules.data ?? []) as any[]).filter((r) => r.item_name_key === nk)];
    // Giá trên thẻ kỹ thuật: lấy theo cùng nguồn với điều kiện 3 (giá NQ của các mã tương đương), để 2 chỗ không lệch nhau.
    const eqPrices = [...new Set(equivs.map((e) => e.price_bhyt).filter((v): v is number => v !== null))].sort((a, b) => a - b);
    const priceMin = eqPrices.length ? eqPrices[0] : (price.get(t.id) ?? null);
    const priceMax = eqPrices.length > 1 ? eqPrices[eqPrices.length - 1] : null;
    const fam = variantsOf.get(String(t.code)) ?? [];
    const selfTraits = withOpenMark([{ code: String(t.code), name: String(t.name), group: t.group_name ?? null }, ...fam.map((v) => ({ code: v.code, name: v.name, group: v.group ?? null }))])[0].traits;
    techniques.push({ code: t.code, name: t.name, group_name: t.group_name, traits: selfTraits, variants: fam, matched_via: viaOf.get(String(t.code)) ?? null, price_bhyt: priceMin, price_bhyt_max: priceMax, approved: own.filter((a) => a.status === "APPROVED").map((a) => deptName.get(a.department_id) ?? "—").sort(), proposed: own.filter((a) => a.status === "PROPOSED").map((a) => deptName.get(a.department_id) ?? "—").sort(),
      ...(() => { const pc = toDvktPayView(matchDvktPayConditions([t.name, ...equivs.map((e) => e.name)], t.code)); return { pay_conditions: pc, icd_hints: icdHintsForTech([t.name, ...equivs.map((e) => e.name)], pc) }; })(),
      icd_allow: (icdOf.get(t.id)?.allow ?? []).map((r) => ({ icd: r.icd, note: r.note })), icd_deny: (icdOf.get(t.id)?.deny ?? []).map((r) => ({ icd: r.icd, note: r.note })), companions: companionsOf.get(t.id) ?? [], qtkt: qtktSummariesFor(String(t.code)),
      conditions: { dm3: dm3Match(t.name), robot: isRobotSurgery(t.name), equivs, icd_allow: ruleRows.filter((r) => r.rule_type === "ALLOW").length, icd_deny: ruleRows.filter((r) => r.rule_type === "DENY").length, credentials } });
  }
  // Tra ngược theo mã ICD (vd I10, I21.0): DVKT nào có quy tắc chỉ định / chống chỉ định khớp mã này.
  let icd: { code: string; allow: any[]; deny: any[] } | null = null;
  if (/^[A-Z]\d{2}(\.\d{1,2})?$/i.test(q)) {
    const all = await fetchAllRows<any>("quy tắc ICD", (x, y) => ctx.admin.from("bhyt_review_rules").select("item_code,item_name,rule_type,icd_prefix,note,basis").eq("organization_id", org).order("id").range(x, y));
    const hit = all.filter((r) => String(r.icd_prefix ?? "").split(/[;,]/).map((x: string) => x.trim()).filter(Boolean).some((p: string) => icdMatches(q, p)));
    const dedupe = (rows: any[]) => { const s2 = new Set<string>(); return rows.filter((r) => { const k = `${r.item_code}|${r.item_name}`; if (s2.has(k)) return false; s2.add(k); return true; }).slice(0, 60); };
    icd = { code: q.toUpperCase(), allow: dedupe(hit.filter((r) => r.rule_type === "ALLOW")), deny: dedupe(hit.filter((r) => r.rule_type === "DENY")) };
  }
  const seen = new Set<string>();
  const rules = [...((ruleCodeRes.data ?? []) as any[]), ...((ruleNameRes.data ?? []) as any[])].filter((r) => { const k = `${r.item_code}|${r.item_name}|${r.rule_type}|${r.icd_prefix}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 40);

  const findings = (findRes.data ?? []) as any[];
  const byPerson = findings.filter((f) => String(f.patient_code ?? "").toLowerCase() === q.toLowerCase() || String(f.case_ref).toLowerCase() === q.toLowerCase());
  if (byPerson.length) await bhytAudit(ctx.admin, ctx.user.id, org, "BHYT_REVIEW_LOOKUP", null, { query: q, matches: byPerson.length }, "Tra cứu ca theo mã người bệnh/mã ca (chỉ đọc).");
  // Thuốc: điều kiện thanh toán theo ghi chú danh mục thuốc BHYT + quy tắc ICD theo tên thuốc (cùng bộ quy tắc ICD của bệnh viện).
  const drugIcd = await attachDrugIcd(ctx.admin, org, drugLookup((drugRes.data ?? []) as any[], q));
  if (drugIcd.error) return NextResponse.json({ error: drugIcd.error }, { status: 400 });
  // ICD gợi ý kèm điều kiện thanh toán (file của phòng trong Drive BHYT_EXCEL): theo mã thuốc, số thứ tự TT 20 hoặc tên hoạt chất.
  const drugs = drugIcd.data.map((d) => ({ ...d, icd_hints: icdHintsForDrug(d, d.routes.flatMap((r) => r.hits.filter((h) => h.list === "TT20").map((h) => h.stt))) }));
  // Hoạt chất chưa có trong danh mục của cơ sở: vẫn tra được ghi chú trong danh mục thuốc BHYT.
  const drug_conditions = drugs.length ? [] : searchDrugPayConditions(q);
  const today = vnToday();
  const vtyt = ((vtytRes.data ?? []) as any[]).map((r) => summarizeTender(catalogToTenderItem(r), today));
  return NextResponse.json({ ok: true, q, techniques, rules, findings, vtyt, icd, drugs, drug_conditions });
}
