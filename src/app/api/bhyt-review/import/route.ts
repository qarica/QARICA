import { srcRowOfLineId } from "@/lib/bhyt-line-groups";
import { NextResponse } from "next/server";
import { classifyCostType, loadCostLookup } from "@/lib/bhyt-cost-type";
import readXlsxFile from "read-excel-file/node";
import { csvToRows } from "@/lib/xlsx-rows";
import { MAX_SOURCE_ROWS } from "@/lib/technique-sources";
import { equivToPl1, findLinesHeader, flaggedIssueType, flaggedRuleCode, parseFlaggedLines, parseReviewLines, runChecks, normDeptKey, nameKey, licenseKey, type ResolverContext } from "@/lib/bhyt-review-engine";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { parseBedCode, splitBedCodes } from "@/lib/bhyt-bed-code";
import { normDeptCode, runStaffRegistrationChecks, type StaffRegistration } from "@/lib/bhyt-staff-registration";
import { runStaffScopeChecksDetailed } from "@/lib/bhyt-staff-scope";
import { buildCrossIndex } from "@/lib/bhyt-cross-partition";
import { buildCoverage, CROSS_FAMILIES, CROSS_PATIENT_RULES, isCrossDraft, type CrossFamily } from "@/lib/bhyt-coverage";
import { buildRuleCatalog } from "@/lib/bhyt-rule-catalog";
import { collapseExpandedRowFindings } from "@/lib/bhyt-expanded-rows";
import { detectBedFileKind, mergePeriodFindings, toPeriodLines } from "@/lib/bhyt-bed-time-sources";
import { runSharedBedChecks, type BedCoverage } from "@/lib/bhyt-shared-bed";
import { applyRuleSettings } from "@/lib/bhyt-rule-catalog";
import { aggregateRisk } from "@/lib/bhyt-risk-aggregate";
import { guardAmounts } from "@/lib/bhyt-amount-guard";
import { annotateFund } from "@/lib/bhyt-money";
import { parseXmlExtras, runChronicVisitTypeChecks, runXmlStandardChecks } from "@/lib/bhyt-xml-standard";
import { bedsAtDay, deptCodeMapAt, loadBedRows, loadBedsByDept, loadDeptCodeMap, loadDeptCodeRows, translateDeptCode } from "@/lib/bhyt-department-codes";
import { runExamFeeChecks } from "@/lib/bhyt-exam-fee-rules";
import { runNoticeChecks } from "@/lib/bhyt-notice-rules";
import { countIntervalUnassessable, intervalCostCodes, isIntervalRule, runIntervalChecks } from "@/lib/bhyt-interval-rules";
import { countDeathUnassessable, runDataQualityChecks } from "@/lib/bhyt-data-quality";
import { isBed, runInpatientChecks } from "@/lib/bhyt-inpatient-rules";
import { EvidenceRecorder, compactEvidence } from "@/lib/bhyt-rule-evidence";
import { hash32 } from "@/lib/bhyt-rule-version";
import { signEvidencePart } from "@/lib/bhyt-evidence-token";
import { getServerSupabaseSecret } from "@/lib/env";
import { runDvktChecks } from "@/lib/bhyt-dvkt-rules";
import { countAgeUnassessable, countDrugRouteUnknown, labIntervalMayApply, runCrossEncounterInteractionChecks } from "@/lib/bhyt-lab-drug-rules";
import { cdhaIntervalMayApply } from "@/lib/bhyt-pttt-cdha-rules";
import { jointInjectionMayApply } from "@/lib/bhyt-dvkt-rules";
import { countStaffSameTimeUnassessable } from "@/lib/bhyt-admin-rules";
import { loadReferenceItems } from "@/lib/bhyt-reference-data";
import { dropDisabledGaps, referenceGaps, runReferenceChecks } from "@/lib/bhyt-reference-rules";
import { runDvktSuffixChecks, runEquipDeadlineChecks, runVtytTenderChecks } from "@/lib/bhyt-vtyt-tender-rules";
import { CATALOG_SELECT, type CatalogRow } from "@/lib/bhyt-vtyt-catalog";
import { fetchAllRows, mapLimit } from "@/lib/bhyt-async";
import { baseEquivCode, runPaymentConditionChecks } from "@/lib/bhyt-payment-condition-rules";
import { PARTIAL_CASE_BATCH_KINDS, PARTIAL_CASE_REASON, type BatchKind } from "@/lib/bhyt-batches";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const CHUNK = 200;
const DB_CONCURRENCY = 4; // số truy vấn tra cứu theo nhóm mã chạy cùng lúc trong một yêu cầu (trình duyệt đang gửi tới 6 phần song song)
const MAX_CHUNK_ROWS = 6000;
const chunks = <T,>(a: T[], n = CHUNK) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));

// Nhập file xuất từ HIS (mã ca, khoa, ICD, mã dịch vụ/thuốc/VTYT, số lượng, đơn giá...) và chạy bộ quy tắc rà soát.
// KHÔNG lưu dòng dữ liệu gốc: chỉ lưu kết quả nghi sai lệch. Nhập lại cùng file không tạo trùng (giữ nguyên trạng thái xử lý đã có).
export async function POST(request: Request) {
  try { return await handlePost(request); } catch (e) {
    // Lỗi tải danh mục tham chiếu (giá, phê duyệt khoa, hồ sơ hành nghề, phạm vi hành nghề) phải báo rõ thay vì trả 500 trống hoặc im lặng bỏ quy tắc.
    const msg = e instanceof Error && /^Không /.test(e.message) ? e.message : "Không thể hoàn tất rà soát do lỗi hệ thống; vui lòng thử lại.";
    return NextResponse.json({ error: msg }, { status: 503 });
  }
}

async function handlePost(request: Request) {
  // Đo thời gian từng khâu (chỉ tên khâu + mili-giây + số dòng, không có dữ liệu người bệnh) để tìm chỗ chậm.
  const t0 = Date.now(); let tm = t0; const timing: Record<string, number> = {};
  const mark = (k: string) => { const n = Date.now(); timing[k] = (timing[k] ?? 0) + (n - tm); tm = n; };
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  mark("xac_thuc_quyen");
  // Hai đường vào: (1) JSON từng phần do trình duyệt đã đọc file (không giới hạn 4,5 MB của máy chủ, dùng cho file lớn);
  // (2) multipart cả file (giữ cho tương thích, chỉ phù hợp file nhỏ).
  const isJson = (request.headers.get("content-type") ?? "").includes("application/json");
  const body: any = isJson ? await request.json().catch(() => null) : null;
  const form = isJson ? null : await request.formData().catch(() => null);
  const param = (k: string) => (isJson ? body?.[k] : form?.get(k));
  const mode = String(param("mode") ?? "preview");
  // Tên file người dùng đã chọn (chỉ để truy nguồn ca; bỏ phần đường dẫn, cắt tối đa 200 ký tự).
  const sourceFile = String(param("file_name") ?? (!isJson && form?.get("file") instanceof File ? (form.get("file") as File).name : "")).split(/[\\/]/).pop()!.trim().slice(0, 200) || null;
  // Lô nhập: ca ghi vào đúng một lô (một file); số thứ tự dòng tiếp nối giữa các phần để xem lại đúng như file gốc.
  const batchId = String(param("batch_id") ?? "").trim() || null;
  const rowOffset = Math.max(0, Math.floor(Number(param("row_offset")) || 0));
  // Lô BHXH nêu sai sót: file chỉ có các dòng bị nêu → quy tắc cần toàn bộ chi phí của ca ghi "chưa đánh giá được".
  let partialCases: string | null = null;
  if (batchId) {
    const { data: batch } = await ctx.admin.from("bhyt_import_batches").select("id,kind").eq("id", batchId).eq("organization_id", ctx.organizationId).maybeSingle();
    if (!batch) return NextResponse.json({ error: "Không tìm thấy lô nhập." }, { status: 400 });
    if (PARTIAL_CASE_BATCH_KINDS.includes(batch.kind as BatchKind)) partialCases = PARTIAL_CASE_REASON;
  }
  if (String(param("mode") ?? "preview") === "commit" && !batchId) return NextResponse.json({ error: "Cần chọn loại và tạo lô nhập trước khi ghi." }, { status: 400 });
  let rows: unknown[][];
  if (isJson) {
    if (!Array.isArray(body?.rows) || !body.rows.every((r: unknown) => Array.isArray(r))) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
    if (body.rows.length > MAX_CHUNK_ROWS + 20) return NextResponse.json({ error: `Mỗi phần tối đa ${MAX_CHUNK_ROWS} dòng.` }, { status: 400 });
    rows = body.rows as unknown[][];
  } else {
    const file = form?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
    if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File vượt quá 10MB." }, { status: 400 });
    try {
      const name = file.name.toLowerCase();
      rows = name.endsWith(".csv")
        ? (csvToRows(await file.text(), true) as unknown[][])
        : ((await readXlsxFile(Buffer.from(await file.arrayBuffer()))) as unknown as { sheet: string; data: unknown[][] }[])[0]?.data ?? [];
    } catch { return NextResponse.json({ error: "Không đọc được file. Dùng .xlsx hoặc .csv." }, { status: 400 }); }
    if (rows.length > MAX_SOURCE_ROWS + 20) return NextResponse.json({ error: `File vượt quá ${MAX_SOURCE_ROWS} dòng.` }, { status: 400 });
  }

  // File BHXH nêu sai sót (mỗi sheet một chuyên đề): đưa thẳng vào sổ để theo dõi giải trình, không chạy bộ quy tắc tự phát hiện.
  if (String(param("kind") ?? "") === "INSURER") return importFlagged(ctx, mode, rows, String(param("topic") ?? "").trim().slice(0, 80) || "BHXH nêu", sourceFile, batchId, rowOffset);

  const parsed = parseReviewLines(rows);
  if (parsed.missing.length) return NextResponse.json({ error: `Thiếu cột bắt buộc: ${parsed.missing.join(", ")}.` }, { status: 400 });
  if (!parsed.lines.length) return NextResponse.json({ error: parsed.skipped ? `Không có dòng hợp lệ trong file: ${parsed.skipped.toLocaleString("vi-VN")} dòng thiếu mã ca (MA_LK) hoặc mã dịch vụ/thuốc/VTYT (MA_DICH_VU, MA_THUOC, MA_VAT_TU, MA_CP). Kiểm tra các cột mã có dữ liệu.` : "Không có dòng hợp lệ trong file." }, { status: 400 });

  mark("doc_va_phan_tich_dong");
  const org = ctx.organizationId;
  const [deps, deptCodeRows, bedsByDept, bedRows] = await Promise.all([
    fetchAllRows<any>("danh sách khoa", (x, y) => ctx.admin.from("departments").select("id,name,code").eq("organization_id", org).eq("is_active", true).order("id").range(x, y)),
    loadDeptCodeRows(ctx.admin, org),
    loadBedsByDept(ctx.admin, org),
    loadBedRows(ctx.admin, org),
  ]);
  const deptByName = new Map((deps ?? []).map((d: any) => [String(d.name).trim().toLowerCase(), d.id as string]));
  // Khớp tên khoa theo khóa chuẩn hóa (bỏ dấu, bỏ tiền tố Khoa/Phòng...): "Khoa Ung bướu" ≡ "ung bướu". Khóa trùng nhau giữa 2 khoa thì không đoán (coi như không nhận dạng).
  const lowerByKey = new Map<string, string | null>();
  for (const d of (deps ?? []) as any[]) { const key = normDeptKey(String(d.name)), lower = String(d.name).trim().toLowerCase(); lowerByKey.set(key, lowerByKey.has(key) && lowerByKey.get(key) !== lower ? null : lower); }
  // Mã khoa có kỳ hiệu lực (effective_from/to): dịch theo NGÀY DỊCH VỤ của dòng; thiếu ngày thì không áp hiệu lực.
  const deptCodeCache = new Map<string, Map<string, string>>();
  const deptCodesAt = (date?: string | null) => { const k = date ?? ""; let m = deptCodeCache.get(k); if (!m) { m = deptCodeMapAt(deptCodeRows, date); deptCodeCache.set(k, m); } return m; };
  const resolveDept = (rawName: string | null | undefined, date?: string | null): string | null => { const name = translateDeptCode(rawName, deptCodesAt(date)); if (!name) return null; const lower = name.trim().toLowerCase(); if (deptByName.has(lower)) return lower; return lowerByKey.get(normDeptKey(name)) ?? null; };
  // File có nhiều cột khoa (TEN_KHOA, MA_KHOA, MA_KHOA_XML1...): lấy giá trị đầu tiên nhận dạng được (mã đã cấu hình hoặc tên khoa); không có thì giữ cột chính.
  for (const l of parsed.lines) {
    const cands = [l.department, ...(l.department_alt ?? [])].filter((x): x is string => !!x);
    if (cands.length > 1) { const hit = cands.find((c) => resolveDept(c, l.order_date)); l.department = hit ?? cands[0]; }
    else if (!l.department && cands.length) l.department = cands[0];
  }
  // Khoa không nhận dạng được thì bỏ qua kiểm tra theo khoa (tránh báo sai do khác cách gọi tên).
  let unknownDept = 0;
  for (const l of parsed.lines) { if (l.department && !resolveDept(l.department, l.order_date)) { unknownDept++; } }
  const lines = parsed.lines.map((l) => ({ ...l, department: l.department && resolveDept(l.department, l.order_date) ? l.department.trim() : l.department }));

  mark("tai_khoa_giuong");
  const itemCodes = [...new Set(lines.map((l) => l.item_code))];
  const ctxData: ResolverContext = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), diag: {} };
  // Quy tắc ICD: theo mã (khai tay) hoặc theo tên dịch vụ (nạp từ file hướng dẫn); ALLOW = chỉ định, DENY = chống chỉ định.
  // Phân trang đầy đủ (thứ tự theo id) — không còn .limit(n) cắt im lặng; lỗi bất kỳ trang nào → dừng với thông báo rõ.
  const [rules, exs, lims] = await Promise.all([
    fetchAllRows<any>("quy tắc ICD", (a, b) => ctx.admin.from("bhyt_review_rules").select("item_code,item_name_key,rule_type,icd_prefix").eq("organization_id", org).order("id").range(a, b)),
    fetchAllRows<any>("điều kiện loại trừ", (a, b) => ctx.admin.from("bhyt_review_exclusions").select("code_a,code_b").eq("organization_id", org).order("id").range(a, b)),
    fetchAllRows<any>("giới hạn thanh toán", (a, b) => ctx.admin.from("bhyt_review_limits").select("scope,match_type,match_value,max_quantity,note").eq("organization_id", org).order("id").range(a, b)),
  ]);
  ctxData.icdDeny = new Map(); ctxData.nameRules = new Map();
  for (const r of (rules ?? []) as { item_code: string | null; item_name_key: string | null; rule_type: "ALLOW" | "DENY"; icd_prefix: string }[]) {
    if (r.item_code) { const m = r.rule_type === "DENY" ? ctxData.icdDeny : ctxData.icdRules; const k = r.item_code.toLowerCase(); m.set(k, [...(m.get(k) ?? []), r.icd_prefix]); }
    if (r.item_name_key) { const e = ctxData.nameRules.get(r.item_name_key) ?? { allow: [], deny: [] }; (r.rule_type === "DENY" ? e.deny : e.allow).push(r.icd_prefix); ctxData.nameRules.set(r.item_name_key, e); }
  }
  ctxData.exclusions = new Map();
  for (const e of (exs ?? []) as { code_a: string; code_b: string }[]) { const a = e.code_a.toLowerCase(), b = e.code_b.toLowerCase(); ctxData.exclusions.set(a, new Set([...(ctxData.exclusions.get(a) ?? []), b])); ctxData.exclusions.set(b, new Set([...(ctxData.exclusions.get(b) ?? []), a])); }
  ctxData.limits = ((lims ?? []) as any[]).map((l) => ({ ...l, max_quantity: Number(l.max_quantity) }));
  const nameMatched = new Set(lines.filter((l) => l.item_name && ctxData.nameRules!.has(nameKey(l.item_name))).map((l) => nameKey(l.item_name!))).size;
  mark("tai_quy_tac_tu_db");
  // Giá trần BHYT theo NQ: trực tiếp theo mã tương đương, hoặc qua mã HIS → mã tham chiếu.
  const refOf = new Map<string, string>();
  const priceOfEquiv = new Map<string, number>();
  // Conflicting reference prices cannot be resolved by database row order.
  const ambiguousPrices = new Set<string>();
  // Kỳ hiệu lực của giá (cột effective_from/effective_to — chỉ có sau migration bổ sung; chưa có thì giữ cách cũ: một mức giá duy nhất, mâu thuẫn → không kết luận).
  // KHÔNG dùng decision_date thay effective_from vì hai trường chưa được xác minh cùng ý nghĩa.
  const nqSeen = new Set<string>(); // mã có trong bảng giá BHYT đã nạp (DVKT_NO_APPROVED_PRICE)
  const periodsOf = new Map<string, { from: string | null; to: string | null; price: number }[]>();
  const probe = await ctx.admin.from("technique_source_records").select("effective_from,effective_to").limit(1);
  const hasPricePeriods = !probe.error;
  const dayOf = (v: unknown) => (v ? String(v).slice(0, 10) : null);
  const addPrice = (code: unknown, value: unknown, from?: unknown, to?: unknown) => {
    if (value === null || value === undefined || value === "") return;
    const key = String(code).trim().toLowerCase();
    if (key) nqSeen.add(key);
    const price = Number(value);
    if (!key || !Number.isFinite(price) || price < 0) return;
    if (hasPricePeriods) periodsOf.set(key, [...(periodsOf.get(key) ?? []), { from: dayOf(from), to: dayOf(to), price }]);
    if (ambiguousPrices.has(key)) return;
    const previous = priceOfEquiv.get(key);
    if (previous !== undefined && previous !== price) {
      priceOfEquiv.delete(key);
      ambiguousPrices.add(key);
    } else priceOfEquiv.set(key, price);
  };
  const priceParts = await mapLimit(chunks(itemCodes), DB_CONCURRENCY, async (part) => {
    const [his, nq] = await Promise.all([
      fetchAllRows<any>("danh mục ánh xạ mã HIS", (x, y) => ctx.admin.from("technique_source_records").select("code,ref_code").eq("organization_id", org).eq("source", "HIS").in("code", part).order("id").range(x, y)),
      fetchAllRows<any>("giá BHYT", (x, y) => ctx.admin.from("technique_source_records").select(hasPricePeriods ? "code,price_bhyt,effective_from,effective_to" : "code,price_bhyt").eq("organization_id", org).eq("source", "NQ_PRICE").in("code", part).order("id").range(x, y)),
    ]);
    return { his, nq };
  });
  const ambiguousRefs = new Set<string>();
  for (const { his, nq } of priceParts) {
    for (const h of his) if (h.ref_code) {
      const key = String(h.code).trim().toLowerCase();
      const ref = String(h.ref_code).trim();
      if (!ref || ambiguousRefs.has(key)) continue;
      if (refOf.has(key) && refOf.get(key)!.toLowerCase() !== ref.toLowerCase()) { refOf.delete(key); ambiguousRefs.add(key); }
      else refOf.set(key, ref);
    }
    for (const n of nq) addPrice(n.code, n.price_bhyt, n.effective_from, n.effective_to);
  }
  const refCodes = [...new Set([...refOf.values()])];
  const refParts = await mapLimit(chunks(refCodes), DB_CONCURRENCY, (part) => fetchAllRows<any>("giá BHYT theo mã tương đương", (x, y) => ctx.admin.from("technique_source_records").select(hasPricePeriods ? "code,price_bhyt,effective_from,effective_to" : "code,price_bhyt").eq("organization_id", org).eq("source", "NQ_PRICE").in("code", part).order("id").range(x, y)));
  for (const nq of refParts) {
    for (const n of nq) addPrice(n.code, n.price_bhyt, n.effective_from, n.effective_to);
  }
  // Điều kiện thanh toán chung (TT 35/2016 Điều 3): mã có đuôi _GT/_TB/_TT tra giá và danh mục dùng chung theo phần số phía trước.
  const queried = new Set([...itemCodes, ...refCodes].map((c) => String(c).trim().toLowerCase()));
  const baseCodes = [...new Set([...itemCodes, ...refCodes].map((c) => baseEquivCode(String(c))).filter((c) => c && !queried.has(c)))];
  const baseParts = await mapLimit(chunks(baseCodes), DB_CONCURRENCY, (part) => fetchAllRows<any>("giá BHYT theo mã gốc", (x, y) => ctx.admin.from("technique_source_records").select("code").eq("organization_id", org).eq("source", "NQ_PRICE").in("code", part).order("id").range(x, y)));
  for (const nq of baseParts) for (const n of nq) nqSeen.add(String(n.code).trim().toLowerCase());
  const equivCandidates = [...new Set([...itemCodes, ...refCodes].flatMap((c) => [String(c).trim(), baseEquivCode(String(c)).toUpperCase()]).filter((c) => /^\d{2}\.\d{4}\.\d{4}$/.test(c)))];
  const sharedKnown = new Set<string>();
  const sharedParts = await mapLimit(chunks(equivCandidates), DB_CONCURRENCY, async (part) => {
    const [a, b] = await Promise.all([
      fetchAllRows<any>("danh mục mã dùng chung", (x, y) => ctx.admin.from("technique_shared_codes").select("ma_dich_vu").in("ma_dich_vu", part).order("id").range(x, y)),
      fetchAllRows<any>("danh mục mã dùng chung (mã tương đương)", (x, y) => ctx.admin.from("technique_shared_codes").select("equiv_code").in("equiv_code", part).order("id").range(x, y)),
    ]);
    return [...a.map((r: any) => r.ma_dich_vu), ...b.map((r: any) => r.equiv_code)];
  });
  for (const part of sharedParts) for (const c of part) if (c) sharedKnown.add(String(c).trim().toLowerCase());
  const sharedCount = await ctx.admin.from("technique_shared_codes").select("id", { count: "exact", head: true });
  const sharedCatalogLoaded = !sharedCount.error && (sharedCount.count ?? 0) > 0;
  // Phân biệt "chưa nạp danh mục giá" với "mã trong file không có trong danh mục giá" (vd. file thuốc): đếm cả danh mục của tổ chức.
  const nqCount = await ctx.admin.from("technique_source_records").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("source", "NQ_PRICE");
  if (!nqCount.error && (nqCount.count ?? 0) > 0) ctxData.priceCatalogLoaded = true;
  // Mẫu 05/DM của cơ sở: đã nạp danh mục kỹ thuật thì mã không khớp được coi là "chưa có trong danh mục" (tầng 1).
  const techCount = await ctx.admin.from("technique_catalog_items").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("is_active", true);
  ctxData.techniqueCatalogLoaded = !techCount.error && (techCount.count ?? 0) > 0;
  // Khoa Khám bệnh: khoa mã KHOA_KHAM_BENH hoặc tên "Khoa Khám bệnh"; mã HIS của khoa này dùng cho các bẫy XML_DEPT_MAPPING_WARNING.
  ctxData.examDepartments = new Set(((deps ?? []) as any[]).filter((d) => String(d.code ?? "").toUpperCase() === "KHOA_KHAM_BENH" || normDeptKey(String(d.name)) === "kham benh").map((d) => String(d.name).trim().toLowerCase()));
  const pl1Of = new Map<string, string>();
  for (const c of itemCodes) {
    const key = c.toLowerCase();
    if (ambiguousRefs.has(key)) continue;
    const refKey = refOf.get(key)?.toLowerCase();
    const p = ambiguousPrices.has(key) || (refKey && ambiguousPrices.has(refKey)) ? undefined : priceOfEquiv.get(key) ?? (refKey ? priceOfEquiv.get(refKey) : undefined);
    if (p !== undefined) ctxData.priceCeiling.set(key, p);
    const periods = periodsOf.get(key) ?? (refKey ? periodsOf.get(refKey) : undefined);
    if (periods?.some((x) => x.from || x.to)) { (ctxData.pricePeriods ??= new Map()).set(key, periods); ctxData.priceCeiling.delete(key); }
    const pl1 = equivToPl1(c) ?? (refOf.has(key) ? equivToPl1(refOf.get(key)!) : null);
    if (pl1) pl1Of.set(key, pl1);
  }
  // Kỹ thuật đã duyệt theo khoa (chỉ mã khớp danh mục kỹ thuật của bệnh viện).
  const pl1Codes = [...new Set(pl1Of.values())];
  const catalogId = new Map<string, string>();
  const catParts = await mapLimit(chunks(pl1Codes), DB_CONCURRENCY, (part) => fetchAllRows<any>("danh mục kỹ thuật", (x, y) => ctx.admin.from("technique_catalog_items").select("id,code").eq("organization_id", org).eq("is_active", true).in("code", part).order("id").range(x, y)));
  for (const data of catParts) {
    for (const t of data) catalogId.set(String(t.code).toLowerCase(), t.id);
  }
  const deptNameById = new Map((deps ?? []).map((d: any) => [d.id as string, String(d.name).trim().toLowerCase()]));
  const approvedByTech = new Map<string, Set<string>>();
  const apprParts = await mapLimit(chunks([...catalogId.values()]), DB_CONCURRENCY, (part) => fetchAllRows<any>("danh mục kỹ thuật được phê duyệt theo khoa", (x, y) => ctx.admin.from("technique_department_approvals").select("technique_id,department_id,effective_date").eq("organization_id", org).eq("status", "APPROVED").in("technique_id", part).order("id").range(x, y)));
  const effectiveByTech = new Map<string, Map<string, string | null>>(); // kỹ thuật → khoa → ngày hiệu lực sớm nhất (null nếu có bản ghi THIẾU ngày: không giả định)
  for (const data of apprParts) {
    for (const a of data) {
      const s = approvedByTech.get(a.technique_id) ?? new Set<string>(); const n = deptNameById.get(a.department_id); if (n) s.add(n); approvedByTech.set(a.technique_id, s);
      if (n) {
        const m = effectiveByTech.get(a.technique_id) ?? new Map<string, string | null>(); const d = a.effective_date ? String(a.effective_date).slice(0, 10) : null;
        if (!m.has(n)) m.set(n, d); else if (m.get(n) !== null && d === null) m.set(n, null); else if (m.get(n) !== null && d !== null && d < (m.get(n) as string)) m.set(n, d);
        effectiveByTech.set(a.technique_id, m);
      }
    }
  }
  ctxData.techniqueCodeOf = pl1Of;
  for (const [code, pl1] of pl1Of) { const id = catalogId.get(pl1.toLowerCase()); if (id && approvedByTech.get(id)?.size) { ctxData.approvedDepartments.set(code, approvedByTech.get(id)!); const eff = effectiveByTech.get(id); if (eff) (ctxData.approvalEffective ??= new Map()).set(code, eff); } }
  mark("tra_cuu_gia_danh_muc");
  // Chuẩn hóa tên khoa về chữ thường để so khớp.
  // Khoa thực hiện (XML3 MA_KHOA, ô trống thì TEN_KHOA; không lấy cột XML1) → tên khoa chuẩn để so danh mục kỹ thuật theo khoa.
  // Mục 2.6: khoa đặt giường thực tế. MA_GIUONG nằm nhờ "X.Y.ZZZ.<MA_KHOA>" → khoa ở hậu tố; không có hậu tố → MA_KHOA XML3 (không lấy XML1).
  // File không có cột khoa XML3 → giữ cách cũ (undefined). BED_MULTI_DEPT_DAY_OVER vẫn tính theo khoa điều trị (department), không theo khoa giường.
  const bedDeptOf = (l: (typeof lines)[number]): { bed_department?: string | null } => {
    const codes = splitBedCodes(l.bed_code);
    const lending = codes.length === 1 ? parseBedCode(codes[0])?.lendingDept ?? null : null;
    if (lending) return { bed_department: resolveDept(lending, l.order_date) ?? normDeptCode(lending).toLowerCase() };
    if (l.exec_department_raw === undefined || l.no_exec_dept_column) return {};
    const raw = (l.exec_department_raw ?? "").trim();
    return { bed_department: raw ? resolveDept(raw, l.order_date) ?? raw.toLowerCase() : null };
  };
  const normLines = lines.map((l) => ({ ...l, department: resolveDept(l.department, l.order_date), ...(l.exec_department_raw !== undefined ? { exec_department: l.exec_department_raw ? resolveDept(l.exec_department_raw, l.order_date) : null } : {}), ...(isBed(l) ? bedDeptOf(l) : {}) }));
  const nameOfLower = new Map((deps ?? []).map((d: any) => [String(d.name).trim().toLowerCase(), String(d.name).trim()]));

  // Chuẩn dữ liệu XML (QĐ 130/4750/3176/3556): chỉ chạy khi file có cột XML; lương cơ sở do người dùng nhập (không hard-code).
  const basicSalary = Number(String(param("basic_salary") ?? "").replace(/[^\d.]/g, "")) || null;
  const xmlExtras = parseXmlExtras(rows, findLinesHeader(rows));
  const evidenceRec = new EvidenceRecorder();
  const xmlDrafts = runXmlStandardChecks(xmlExtras, { basicSalary, standard: String(param("xml_standard") ?? "") === "3556" ? "3556" : "3176" }, evidenceRec);
  const lineCodes = [...new Set(normLines.map((l) => l.item_code.trim()).filter(Boolean))];
  // Thư viện chuyên đề đã bỏ khỏi QARICA (18/12/2026): quy tắc khoảng cách chỉ chạy theo cấu hình trong mã (LAB_INTERVAL_*, CDHA_INTERVAL_*, VBHN 17).
  const topicRows: never[] = [];
  // Ba nguồn độc lập (hồ sơ hành nghề, danh mục tham chiếu, danh mục thầu theo mã) tải cùng lúc thay vì nối đuôi.
  const [creds, refItems, tenderParts] = await Promise.all([
    fetchAllRows<any>("danh mục hồ sơ hành nghề", (x, y) => ctx.admin.from("practitioner_credentials").select("id,license_number,license_expiry_date").eq("organization_id", org).not("license_number", "is", null).order("id").range(x, y)),
    loadReferenceItems(ctx.admin, org),
    mapLimit(chunks(lineCodes, 200), DB_CONCURRENCY, (part) => fetchAllRows<any>("danh mục VTYT thầu", (x, y) => ctx.admin.from("bhyt_vtyt_catalog").select(CATALOG_SELECT).eq("organization_id", org).in("ma_vat_tu", part).order("id").range(x, y))),
  ]);
  const patientOfCase = new Map<string, string>();
  for (const l of lines) if (l.patient_code && !patientOfCase.has(l.case_ref.toLowerCase())) patientOfCase.set(l.case_ref.toLowerCase(), l.patient_code);
  // Truy người chỉ định/thực hiện: nối mã hành nghề trong file với hồ sơ hành nghề đã quản lý (khớp số CCHN).
  const credByKey = new Map<string, string | null>();
  const shortCredByKey = new Map<string, string | null>();
  const registerCredential = (map: Map<string, string | null>, key: string, id: string) => {
    if (!key) return;
    map.set(key, map.has(key) && map.get(key) !== id ? null : id);
  };
  for (const c of (creds ?? []) as { id: string; license_number: string }[]) {
    registerCredential(credByKey, licenseKey(c.license_number), c.id);
    registerCredential(shortCredByKey, licenseKey(c.license_number.split("/")[0]), c.id);
  }
  const resolvePractitioner = (code: string | null | undefined) => {
    if (!code) return null;
    const exact = licenseKey(code);
    if (!exact) return null;
    // An ambiguous exact match must not fall back to a shorter license key.
    if (credByKey.has(exact)) return credByKey.get(exact) ?? null;
    const short = licenseKey(code.split("/")[0]);
    return short ? shortCredByKey.get(short) ?? null : null;
  };
  const licenseExpiryById = new Map(((creds ?? []) as { id: string; license_expiry_date: string | null }[]).map((c) => [c.id, c.license_expiry_date]));
  const staffDirectory = { size: (creds ?? []).length, known: (code: string) => !!resolvePractitioner(code), licenseExpiry: (code: string) => licenseExpiryById.get(resolvePractitioner(code) ?? "") ?? null };
  // Danh mục VTYT trúng thầu: chỉ nạp các mã vật tư có trong file (theo lô nhỏ); chưa nạp danh mục thì các quy tắc thầu tự bỏ qua.
  const tenderCatalog: CatalogRow[] = [];
  for (const tr of tenderParts) tenderCatalog.push(...(tr as unknown as CatalogRow[]));
  const refDrafts = [...runReferenceChecks(normLines, { items: refItems, staff: staffDirectory }, evidenceRec), ...runVtytTenderChecks(normLines, tenderCatalog, evidenceRec), ...runDvktSuffixChecks(normLines, evidenceRec), ...runEquipDeadlineChecks(normLines, refItems, evidenceRec),
    ...runPaymentConditionChecks(normLines, { pricedCodes: nqSeen, priceCatalogLoaded: !!ctxData.priceCatalogLoaded, sharedCodes: sharedKnown, sharedCatalogLoaded, refOf: new Map([...refOf].map(([k, v]) => [k, v.toLowerCase()] as [string, string])) }, evidenceRec)];
  // Người thực hiện làm kỹ thuật ngoài phạm vi hành nghề (TT 32/2023): dùng hàm kiểm tra phạm vi đã có theo hồ sơ hành nghề + danh mục kỹ thuật của tổ chức.
  mark("tai_du_lieu_khac_tu_db");
  const isAmbiguousPractitioner = (code: string | null | undefined) => {
    if (!code) return false;
    const exact = licenseKey(code);
    if (!exact) return false;
    if (credByKey.has(exact)) return credByKey.get(exact) === null;
    const short = licenseKey(code.split("/")[0]);
    return !!short && shortCredByKey.has(short) && shortCredByKey.get(short) === null;
  };
  // Phân quyền/văn bản cho phép thực hiện kỹ thuật (module Danh mục kỹ thuật sẵn có): GRANTED và còn hiệu lực tại ngày dịch vụ.
  const privRows = await fetchAllRows<any>("phân quyền kỹ thuật", (x, y) => ctx.admin.from("technique_practitioner_privileges").select("credential_id,technique_id,status,granted_at,revoked_at").eq("organization_id", org).order("id").range(x, y));
  const privBy = new Map<string, { from: string | null; to: string | null }[]>();
  for (const r of privRows) if (r.status === "GRANTED") { const k = `${r.credential_id}|${r.technique_id}`; privBy.set(k, [...(privBy.get(k) ?? []), { from: r.granted_at ? String(r.granted_at).slice(0, 10) : null, to: r.revoked_at ? String(r.revoked_at).slice(0, 10) : null }]); }
  const { findings: scopeDrafts, coverage: staffCoverage } = await runStaffScopeChecksDetailed(normLines, {
    hasAuthorization: (pid, tid, onDate) => { const ps = privBy.get(`${pid}|${tid}`); if (!ps?.length) return false; if (!onDate) return "UNKNOWN_DATE"; return ps.some((p) => (p.from === null || p.from <= onDate) && (p.to === null || onDate < p.to)); },
    resolvePractitioner, pl1Of, catalogId, isAmbiguous: isAmbiguousPractitioner, licenseExpiry: (pid) => licenseExpiryById.get(pid) ?? null,
    checkScope: async (pid, techniqueIds) => {
      const rpc = await ctx.admin.rpc("qlcl_practice_scope_check_v1", { p_organization_id: org, p_credential_id: pid, p_technique_ids: techniqueIds });
      if (rpc.error) throw new Error("Không thể kiểm tra phạm vi hành nghề; vui lòng thử lại.");
      return (rpc.data ?? []) as { technique_id: string; status: string }[];
    },
  }, evidenceRec);
  // Nhân sự đăng ký KCB BHYT (bảng có thể chưa được áp trên môi trường này → coi là CHƯA NẠP, không báo lỗi giả "không đăng ký").
  // Tải ĐỦ danh sách bằng phân trang (limit() đơn lẻ bị cắt ở giới hạn hàng của PostgREST → thiếu nhân sự sẽ bị hiểu nhầm là "chưa đăng ký"). Cột meta chỉ có sau migration 20261213000006.
  const regCols = (meta: boolean) => `staff_code,license_number,his_dept_code,scope_code,daily_from,daily_to,weekdays,valid_from,valid_to${meta ? ",reg_kind,list_completeness" : ""}`;
  const loadRegs = (meta: boolean) => fetchAllRows<any>("danh sách nhân sự đăng ký KCB BHYT", (x, y) => ctx.admin.from("bhyt_kcb_staff_registrations").select(regCols(meta)).eq("organization_id", org).order("id").range(x, y));
  let regRows: any[] = []; let regMeta = true; let regLoadFailed = false;
  try { regRows = await loadRegs(true); } catch { try { regMeta = false; regRows = await loadRegs(false); } catch { regLoadFailed = true; regRows = []; } }
  const registrations: StaffRegistration[] = regRows.map((r) => ({ staff_code: String(r.staff_code), license_number: r.license_number ?? null, his_dept_code: String(r.his_dept_code), scope_code: r.scope_code ?? null, daily_from: r.daily_from ?? null, daily_to: r.daily_to ?? null, weekdays: (r.weekdays ?? []) as number[], valid_from: r.valid_from ?? null, valid_to: r.valid_to ?? null, kind: (regMeta ? r.reg_kind : "REGISTERED") ?? "REGISTERED" }));
  // Đầy đủ chỉ khi MỌI dòng của danh sách được khai FULL; lỗi tải/không rõ → UNKNOWN (không kết luận).
  const regCompleteness = !regLoadFailed && regMeta && regRows.length > 0 && regRows.every((r) => r.list_completeness === "FULL") ? "FULL" : regRows.some((r) => r.list_completeness === "PARTIAL") ? "PARTIAL" : "UNKNOWN";
  // Mã khoa XML3 của dòng để so với MA_KHOA của Mẫu 02/DM: ô là mã thì dùng nguyên; ô là tên khoa (TEN_KHOA) thì tra mã HIS đã cấu hình của khoa đó.
  const codeByDeptName = new Map<string, string>();
  for (const r of deptCodeRows) if (!codeByDeptName.has(r.name)) codeByDeptName.set(r.name, r.code);
  const xml3DeptCode = (l: (typeof normLines)[number]): string | null => {
    const raw = (l.exec_department_raw ?? "").trim();
    if (!raw) return null;
    if (/^[A-Za-z]{0,3}\d+(\.\d+)*$/.test(raw)) return raw;
    const name = resolveDept(raw, l.order_date);
    return name ? codeByDeptName.get(name) ?? null : null;
  };
  const examDeptCodes = new Set(deptCodeRows.filter((r) => ctxData.examDepartments?.has(r.name)).map((r) => normDeptCode(r.code)));
  // Mẫu 02/DM → khoa đăng ký của từng người (cho bẫy Khoa Khám bệnh của TECHNIQUE_NOT_APPROVED_FOR_DEPT).
  const staffDepartments = new Map<string, Set<string>>();
  for (const r of registrations) for (const k of [r.staff_code, r.license_number].filter(Boolean).map((x) => String(x).trim().toLowerCase())) {
    const set = staffDepartments.get(k) ?? new Set<string>();
    for (const c of String(r.his_dept_code).split(";").map((x) => x.trim()).filter(Boolean)) { const n = resolveDept(c, r.valid_from); if (n) set.add(n); }
    staffDepartments.set(k, set);
  }
  ctxData.staffDepartments = staffDepartments;
  const { findings: regDrafts, coverage: regCoverage } = runStaffRegistrationChecks(normLines, {
    registrations,
    deptCodeOf: (l) => xml3DeptCode(l as (typeof normLines)[number]),
    examDeptCodes,
    needsStaff: (l) => !isBed(l),
    completeness: regCompleteness,
  }, evidenceRec);
  // Nằm ghép / lượt giường: nhóm theo khoa; khoa chưa ánh xạ được thì dùng mã khoa gốc trong file (không bỏ qua dòng, không gộp nhầm khoa khác nhau).
  mark("kiem_tra_pham_vi_hanh_nghe");
  const ownFrom = String(param("own_from") ?? ""), ownTo = String(param("own_to") ?? "");
  const ownDays = /^\d{4}-\d{2}-\d{2}$/.test(ownFrom) && /^\d{4}-\d{2}-\d{2}$/.test(ownTo) ? { from: ownFrom, to: ownTo } : null;
  const bedLines = lines.map((l) => ({ ...l, department: resolveDept(l.department, l.order_date) ?? (l.department ? l.department.trim() : null), ...(isBed(l) ? bedDeptOf(l) : {}) }));
  const bedCoverage: BedCoverage = { considered: 0, missingPatient: 0, missingTime: 0, badQuantity: 0, assessed: 0 };
  const bedPrimary = runSharedBedChecks(bedLines, isBed, bedCoverage, evidenceRec, ownDays ?? undefined);
  // Đối chứng nguồn thời gian: file đã xử lý có TU_NGAY/TU_GIO–DEN_NGAY/DEN_GIO → chạy lại nằm ghép theo kỳ đó (recorder riêng, không nhân đôi bằng chứng) và chỉ bổ sung chi phí nguồn chuẩn không bắt.
  const bedFileKind = detectBedFileKind(bedLines);
  const periodRun = bedFileKind === "XML3_STANDARD" ? { drafts: bedPrimary, added: 0 } : mergePeriodFindings(bedPrimary, runSharedBedChecks(toPeriodLines(bedLines), isBed, undefined, new EvidenceRecorder(), ownDays ?? undefined), bedLines);
  const bedDrafts = [...periodRun.drafts];
  const scopeParam = String(param("scope") ?? "all");
  const familyParam = String(param("family") ?? "");
  const allDrafts = [...runChecks(normLines, ctxData, evidenceRec), ...runExamFeeChecks(normLines, evidenceRec), ...runNoticeChecks(normLines, evidenceRec), ...runDataQualityChecks(normLines, { standard: String(param("xml_standard") ?? "") === "3556" ? "3556" : "3176", partialCases }, evidenceRec), ...runInpatientChecks(normLines, { examDepartments: ctxData.examDepartments, bedsByDept, bedsAt: (d, day) => bedsAtDay(bedRows, d, day), ownDays: ownDays ?? undefined, partialCases }, evidenceRec), ...runDvktChecks(normLines, evidenceRec, refItems), ...refDrafts, ...scopeDrafts, ...regDrafts, ...(scopeParam === "all" || (scopeParam === "cross" && (!String(param("family") ?? "") || String(param("family")) === "interval")) ? runIntervalChecks(normLines, (topicRows ?? []) as any[], evidenceRec) : []), ...xmlDrafts, ...runChronicVisitTypeChecks(xmlExtras, patientOfCase, evidenceRec), ...bedDrafts].map((f) => ({ ...f, patient_code: f.patient_code ?? patientOfCase.get(f.case_ref.toLowerCase()) ?? null, department: f.department ? nameOfLower.get(f.department) ?? f.department : null }));
  // Cấu hình quy tắc của tổ chức: quy tắc đã tắt không sinh phát hiện; có thể đổi mức nguy cơ (xem tab Quy tắc).
  mark("chay_bo_quy_tac");
  const ruleSettings = await fetchAllRows<any>("cấu hình quy tắc", (x, y) => ctx.admin.from("bhyt_review_rule_settings").select("rule_code,enabled,risk_override").eq("organization_id", org).order("rule_code").range(x, y));
  // Giữ NGUYÊN số tiền nguy cơ gốc của từng phát hiện; tổng hợp (cộng thẳng / cận dưới không trùng / chưa xác định) tính riêng ở `risk`.
  // Phạm vi quy tắc: "local" = mọi quy tắc trừ quy tắc liên người bệnh; "cross" = CHỈ quy tắc liên người bệnh trên toàn file (một lần gọi chứa mọi dòng liên quan); mặc định "all".
  const familyRules = new Set<string>(familyParam && familyParam in CROSS_FAMILIES ? CROSS_FAMILIES[familyParam as CrossFamily] : []);
  if (scopeParam === "all" || (scopeParam === "cross" && (!familyParam || familyParam === "interaction"))) allDrafts.push(...runCrossEncounterInteractionChecks(normLines, evidenceRec, refItems).map((f) => ({ ...f, patient_code: f.patient_code ?? patientOfCase.get(f.case_ref.toLowerCase()) ?? null, department: f.department ? nameOfLower.get(f.department) ?? f.department : null })));
  // Chuyên đề ứng viên (cần hồ sơ ngoài dòng chi phí) chạy trong engine chính, khử trùng với mọi phát hiện đã có trên cùng dòng.
  const scoped = scopeParam === "local" ? allDrafts.filter((d) => !isCrossDraft(d)) : scopeParam === "cross" ? allDrafts.filter((d) => isCrossDraft(d) && (familyParam === "interval" ? isIntervalRule(d.rule_code) : (!familyRules.size || familyRules.has(d.rule_code)))) : allDrafts;
  const collapsedRows = collapseExpandedRowFindings(scoped, normLines);
  const guarded = guardAmounts(applyRuleSettings(collapsedRows.drafts, (ruleSettings ?? []) as never), normLines);
  const fund = annotateFund(guarded.drafts, normLines as never);
  const drafts = fund.drafts;
  const risk = aggregateRisk(drafts);
  // Bằng chứng thực thi ghi tại nơi quy tắc chạy. Lượt "cross" chỉ có hiệu lực với quy tắc liên người bệnh (các quy tắc khác chạy trên tập dòng con, không được cộng dồn); lượt "local" bỏ bằng chứng của quy tắc liên người bệnh.
  if (xmlExtras.length === 0) for (const r of buildRuleCatalog()) if (r.code.startsWith("XML_")) evidenceRec.skip(r.code, "File không có cột XML nên quy tắc chuẩn dữ liệu XML không chạy");
  const crossSet = new Set<string>(CROSS_PATIENT_RULES as readonly string[]);
  const ruleEvidence = Object.fromEntries(Object.entries(evidenceRec.finalize(drafts)).filter(([c]) => (scopeParam === "local" ? (!crossSet.has(c) && !isIntervalRule(c)) : scopeParam === "cross" ? (crossSet.has(c) || (isIntervalRule(c) && (!familyParam || familyParam === "interval")) || (c === "DRUG_SAFETY_PAIR" && (!familyParam || familyParam === "interaction"))) : true)));
  // Độ phủ: quy tắc/dòng KHÔNG đánh giá được (thiếu tham chiếu hoặc thiếu dữ liệu) — để "không có phát hiện" không bị hiểu là "đã kiểm tra đạt".
  const coverage = buildCoverage({
    rulesTotal: buildRuleCatalog().length,
    referenceGaps: dropDisabledGaps(referenceGaps(normLines, { items: refItems, staff: staffDirectory }), (ruleSettings ?? []) as never),
    staffScope: staffCoverage as never, bed: bedCoverage,
    unassessable: { ...(ctxData.diag ?? {}), age: countAgeUnassessable(normLines), drug_route_unknown: countDrugRouteUnknown(normLines), death: countDeathUnassessable(normLines), interval: countIntervalUnassessable(normLines, (topicRows ?? []) as any[]), staff_same_time: countStaffSameTimeUnassessable(normLines), staff_reg_no_data: regCoverage.byReason.NO_REGISTRATION_DATA ?? 0, staff_reg_date_missing: regCoverage.byReason.SERVICE_DATE_MISSING ?? 0, staff_reg_dept_unresolved: regCoverage.byReason.DEPT_UNRESOLVED ?? 0, staff_reg_time_unknown: regCoverage.byReason.TIME_UNKNOWN ?? 0, staff_reg_list_incomplete: regCoverage.byReason.LIST_INCOMPLETE ?? 0, staff_reg_exec_missing: regCoverage.byReason.EXEC_DATE_MISSING ?? 0, cross_family_skipped: Math.max(0, Math.floor(Number(param("cross_skipped")) || 0)) },
    unknownDepartmentLines: unknownDept,
    chunkTotal: scopeParam === "all" ? Math.max(1, Math.floor(Number(param("chunk_total")) || 1)) : 1, // local/cross: phần liên người bệnh đã có lượt gọi toàn file riêng
  });
  const byRule: Record<string, number> = {};
  for (const f of drafts) byRule[f.rule_code] = (byRule[f.rule_code] ?? 0) + 1;
  const staffCodes = new Set(drafts.map((d) => d.ordering_staff).filter(Boolean) as string[]);
  const wantIndex = scopeParam === "local" && Math.floor(Number(param("chunk_total")) || 1) > 1;
  // Bằng chứng do MÁY CHỦ ký theo từng phần: trình duyệt gửi lại khi lưu lô, máy chủ xác minh trước khi dựng báo cáo.
  // Băm NỘI DUNG cấu hình toàn tổ chức đã dùng (quy tắc ICD, loại trừ, giới hạn, cài đặt quy tắc, chuyên đề, tham chiếu, giường, danh mục thầu, tham số); đổi nội dung → băm đổi.
  const configFp = hash32(JSON.stringify([rules, exs, lims, ruleSettings, topicRows, (refItems as any[]).map((i) => [i.kind, i.code, i.valid_from, i.valid_to, i.attrs]), bedRows, tenderCatalog, param("xml_standard") ?? "", param("basic_salary") ?? ""]));
  let evidencePart: unknown;
  try {
    const sc = scopeParam === "local" || scopeParam === "cross" ? scopeParam : "all";
    const pt = Math.max(1, Math.floor(Number(param("part_total")) || 1)), pk = Math.max(0, Math.floor(Number(param("chunk_index")) || 0));
    evidencePart = signEvidencePart(getServerSupabaseSecret(), { org, meta: { s: sc, k: pk, t: pt, l: lines.length, c: configFp, b: batchId ?? undefined }, by_rule: byRule, e: compactEvidence(ruleEvidence) });
  } catch { evidencePart = undefined; }
  const summary = { bed_time_sources: { file_kind: bedFileKind, period_findings_added: periodRun.added }, expanded_rows_collapsed: collapsedRows.collapsed, fund_estimate: { annotated: fund.annotated, line_money_mismatch: fund.mismatched, line_money_incomplete: fund.incomplete }, amount_guard: { exceeded: guarded.exceeded, unverifiable: guarded.unverifiable, invalid: guarded.invalid, non_fee_for_service: guarded.nonFeeForService, by_rule: guarded.byRule }, ...(wantIndex ? { cross_index: buildCrossIndex(normLines, bedLines as never, (ctxData.limits ?? []).filter((m: { scope: string }) => m.scope === "FACILITY_DAY") as never, intervalCostCodes((topicRows ?? []) as any[]), (l) => labIntervalMayApply(l.item_name) || cdhaIntervalMayApply(l) || jointInjectionMayApply(l)) } : {}), staff_codes: staffCodes.size, staff_resolved: [...staffCodes].filter((c) => resolvePractitioner(c)).length, lines: lines.length, staff_columns: parsed.columns.includes("ordering_staff"), skipped: parsed.skipped, unknown_department_lines: unknownDept, age_unassessable_lines: countAgeUnassessable(normLines), findings: drafts.length, flagged_line_keys: [...new Set(drafts.map((d) => (d.line_id ? `L|${d.line_id}` : `C|${d.case_ref.toLowerCase()}|${String(d.item_code ?? "").toLowerCase()}`)))], by_rule: byRule, evaluated: ruleEvidence, evidence_part: evidencePart, risk, coverage, rules_loaded: (rules ?? []).length, name_rules_matched: nameMatched, price_checked_items: ctxData.priceCeiling.size, dept_checked_items: ctxData.approvedDepartments.size };

  // Ghi: bỏ qua ca + quy tắc + mã mục đã có (giữ trạng thái xử lý); chỉ thêm dòng mới.
  mark("cai_dat_quy_tac_va_tong_ket");
  const caseRefs = [...new Set(drafts.map((d) => d.case_ref))];
  const existing = new Set<string>();
  // line_id (migration 20261213000003): có cột thì khóa trùng theo DÒNG NGUỒN; chưa có thì giữ khóa cũ (case|rule|item).
  const hasLineId = !(await ctx.admin.from("bhyt_review_findings").select("line_id").limit(1)).error;
  // Tiền của DÒNG chi phí (dùng khi chốt xuất toán): cột tiền xuất toán/BHYT từ chối của file, không có thì THANH_TIEN_BH, không có thì đơn giá × số lượng.
  // Cột line_amount chỉ có sau migration 20261218000001; chưa có thì không ghi (luồng xuất toán lấy tiền nguy cơ lớn nhất của dòng).
  const hasLineAmount = !(await ctx.admin.from("bhyt_review_findings").select("line_amount").limit(1)).error;
  const amountOfLine = new Map<string, number | null>();
  if (hasLineAmount) for (const l of lines) if (l.line_id && !amountOfLine.has(l.line_id)) amountOfLine.set(l.line_id, lineRefundBase(l));
  const dupKey = (d: { case_ref: string; rule_code: string; item_code: string; line_id?: string | null }) => hasLineId && d.line_id ? `${d.case_ref.toLowerCase()}|${d.rule_code}|L:${d.line_id}` : `${d.case_ref.toLowerCase()}|${d.rule_code}|${String(d.item_code ?? "").toLowerCase()}`;
  const existParts = batchId ? await mapLimit(chunks(caseRefs), DB_CONCURRENCY, (part) => fetchAllRows<any>("phát hiện đã có trong lô", (x, y) => ctx.admin.from("bhyt_review_findings").select(hasLineId ? "case_ref,rule_code,item_code,line_id" : "case_ref,rule_code,item_code").eq("organization_id", org).eq("batch_id", batchId).eq("source", "IMPORT").in("case_ref", part).order("id").range(x, y))) : [];
  for (const data of existParts) {
    for (const e of data as any[]) existing.add(dupKey(e));
  }
  const isNew = (d: { case_ref: string; rule_code: string; item_code: string; line_id?: string | null }) => !existing.has(dupKey(d));
  if (mode !== "commit") {
    mark("danh_dau_ca_moi");
    const timing_ms = { ...timing, tong: Date.now() - t0 };
    console.info("[bhyt-import-timing]", JSON.stringify({ rows: lines.length, mode, ...timing_ms }));
    return NextResponse.json({ ok: true, preview: true, ...summary, new_findings: drafts.filter(isNew).length, duplicates: drafts.filter((d) => !isNew(d)).length, sample: drafts.slice(0, 20), timing_ms });
  }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  // Loại chi phí từng dòng: nhóm chi phí trong file (nếu có) → danh mục VTYT thầu → danh mục kỹ thuật.
  const groupOfItem = new Map<string, string>();
  for (const l of lines) if (l.group_code && !groupOfItem.has(l.item_code.toLowerCase())) groupOfItem.set(l.item_code.toLowerCase(), String(l.group_code));
  const costLookup = await loadCostLookup(ctx.admin, org, drafts.map((d) => d.item_code));
  // Số dòng: dòng Excel thật của dòng chi phí (có trong line_id từ khi trình duyệt gắn số dòng gốc); không có thì giữ số thứ tự cũ.
  const fresh = drafts.map((d, i) => ({ d, row_no: srcRowOfLineId(d.line_id) ?? rowOffset + i + 1 })).filter(({ d }) => isNew(d)).map(({ d, row_no }) => ({
    ...(hasLineId ? { line_id: d.line_id ?? null } : {}), ...(hasLineAmount ? { line_amount: d.line_id ? amountOfLine.get(d.line_id) ?? null : null } : {}), batch_id: batchId, source_row_no: row_no, organization_id: org, cost_type: classifyCostType({ group_code: groupOfItem.get(d.item_code.toLowerCase()), item_code: d.item_code }, costLookup), review_date: d.review_day ?? d.order_date ?? today, department_id: d.department ? deptByName.get(d.department.toLowerCase()) ?? null : null,
    case_ref: d.case_ref, patient_code: d.patient_code ? String(d.patient_code).slice(0, 60) : null, issue_type: d.issue_type, risk_level: d.risk_level, amount_at_risk: d.amount_at_risk === null ? null : Math.round(d.amount_at_risk),
    description: d.description, source: "IMPORT", source_file: sourceFile, rule_code: d.rule_code, item_code: d.item_code, item_name: d.item_name, created_by: ctx.user.id, updated_by: ctx.user.id,
    ordering_staff_code: d.ordering_staff ?? null, performing_staff_code: d.performing_staff ?? null,
    ordering_practitioner_id: resolvePractitioner(d.ordering_staff), performing_practitioner_id: resolvePractitioner(d.performing_staff),
  }));
  mark("tim_ca_da_co_va_chi_phi");
  let inserted = 0;
  for (const part of chunks(fresh, 500)) {
    const { error } = await ctx.admin.from("bhyt_review_findings").insert(part);
    if (!error) { inserted += part.length; continue; }
    if (error.code !== "23505") return NextResponse.json({ error: error.message, inserted }, { status: 400 });
    // Có người vừa ghi cùng ca (ràng buộc duy nhất trong database): ghi từng dòng, bỏ qua dòng đã có thay vì hỏng cả lô.
    for (const row of part) {
      const one = await ctx.admin.from("bhyt_review_findings").insert(row);
      if (!one.error) inserted++;
      else if (one.error.code !== "23505") return NextResponse.json({ error: one.error.message, inserted }, { status: 400 });
    }
  }
  // Ca đã có trong sổ từ trước khi lưu mã người bệnh: bổ sung mã (chỉ điền chỗ trống, không ghi đè) để gộp được theo người bệnh.
  const backfill = new Map<string, Set<string>>();
  for (const d of drafts) if (d.patient_code && !isNew(d)) { const k = String(d.patient_code).slice(0, 60); backfill.set(k, (backfill.get(k) ?? new Set()).add(d.case_ref)); }
  const entries = [...backfill.entries()];
  for (let i = 0; i < entries.length; i += 20) {
    await Promise.all(entries.slice(i, i + 20).map(([code, cases]) => ctx.admin.from("bhyt_review_findings").update({ patient_code: code }).eq("organization_id", org).eq("source", "IMPORT").is("patient_code", null).in("case_ref", [...cases])));
  }
  // Ca đã có nhưng trước đây chưa nhận dạng được khoa: bổ sung khoa (chỉ điền chỗ trống, không ghi đè).
  const deptBackfill = new Map<string, Set<string>>();
  for (const d of drafts) { const id = d.department ? deptByName.get(d.department.toLowerCase()) : null; if (id && !isNew(d)) deptBackfill.set(id, (deptBackfill.get(id) ?? new Set()).add(d.case_ref)); }
  for (const [deptId, cases] of deptBackfill) {
    for (const part of chunks([...cases], 100)) await ctx.admin.from("bhyt_review_findings").update({ department_id: deptId }).eq("organization_id", org).eq("source", "IMPORT").is("department_id", null).in("case_ref", part);
  }
  mark("ghi_ket_qua_va_bo_sung");
  const duplicatesTotal = drafts.length - inserted;
  await bhytAudit(ctx.admin, ctx.user.id, org, "BHYT_REVIEW_IMPORT", null, { ...summary, inserted, duplicates: duplicatesTotal }, "Nhập file HIS và chạy rà soát rủi ro BHYT.");
  const timing_ms = { ...timing, tong: Date.now() - t0 };
  console.info("[bhyt-import-timing]", JSON.stringify({ rows: lines.length, mode, ...timing_ms }));
  return NextResponse.json({ ok: true, ...summary, inserted, duplicates: duplicatesTotal, timing_ms });
}

async function importFlagged(ctx: { admin: any; organizationId: string; user: { id: string } }, mode: string, rows: unknown[][], topic: string, sourceFile: string | null, batchId: string | null, rowOffset: number) {
  const parsed = parseFlaggedLines(rows);
  if (parsed.missing.length) return NextResponse.json({ error: `Sheet "${topic}" thiếu cột bắt buộc: ${parsed.missing.join(", ")}.` }, { status: 400 });
  if (!parsed.lines.length) return NextResponse.json({ ok: true, flagged: true, topic, lines: 0, skipped: parsed.skipped, findings: 0, inserted: 0, duplicates: 0 });
  const org = ctx.organizationId;
  const rule_code = flaggedRuleCode(topic);
  const issue_type = flaggedIssueType(topic);
  const deps = await fetchAllRows<any>("danh sách khoa", (x, y) => ctx.admin.from("departments").select("id,name").eq("organization_id", org).eq("is_active", true).order("id").range(x, y));
  const deptByName = new Map((deps ?? []).map((d: any) => [String(d.name).trim().toLowerCase(), d.id as string]));
  const deptCodes = await loadDeptCodeMap(ctx.admin, org);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const desc = `BHXH nêu: ${topic}${parsed.note ? ` — ${parsed.note}` : ""}. Cần giải trình hoặc điều chỉnh.`;
  const amountOf = (l: { amount: number | null; refused_amount?: number | null; unit_price: number | null; quantity: number | null }) => { const a = l.refused_amount ?? l.amount ?? (l.unit_price !== null && l.quantity !== null && l.quantity > 0 ? l.unit_price * l.quantity : null); return a === null ? null : Math.round(a); };
  const hasLineAmount = !(await ctx.admin.from("bhyt_review_findings").select("line_amount").limit(1)).error;
  const drafts = parsed.lines.map((l) => ({ l, key: `${l.case_ref.toLowerCase()}|${rule_code}|${l.item_code.toLowerCase()}|${l.order_date ?? l.result_date ?? today}|${l.result_date ?? ""}` }));
  const uniq = new Map(drafts.map((d) => [d.key, d.l]));
  // Độ phủ: ca BHXH nêu mà hệ thống đã cảnh báo trước bằng quy tắc khác (cùng mã ca).
  const flaggedCases = [...new Set([...uniq.values()].map((l) => l.case_ref.toLowerCase()))];
  const warnedCases = new Set<string>();
  for (const part of chunks(flaggedCases)) {
    const data = await fetchAllRows<any>("phát hiện đã cảnh báo trước", (x, y) => ctx.admin.from("bhyt_review_findings").select("case_ref").eq("organization_id", org).not("rule_code", "like", "BHXH\\_%").in("case_ref", part).order("id").range(x, y));
    for (const e of data) warnedCases.add(String(e.case_ref).toLowerCase());
  }
  const summary = { ok: true, flagged: true, topic, rule_code, lines: parsed.lines.length, skipped: parsed.skipped, findings: uniq.size, cases: flaggedCases.length, pre_warned_cases: flaggedCases.filter((c) => warnedCases.has(c)).length };
  if (mode !== "commit") return NextResponse.json({ ...summary, preview: true, sample: [...uniq.values()].slice(0, 5).map((l) => ({ case_ref: l.case_ref, description: `${l.item_name ?? l.item_code}` })) });
  const existing = new Set<string>();
  const caseRefs = [...new Set([...uniq.values()].map((l) => l.case_ref))];
  for (const part of chunks(caseRefs)) {
    if (!batchId) break;
    const data = await fetchAllRows<any>("phát hiện BHXH đã có trong lô", (x, y) => ctx.admin.from("bhyt_review_findings").select("case_ref,rule_code,item_code,review_date,result_date").eq("organization_id", org).eq("batch_id", batchId).eq("source", "IMPORT").eq("rule_code", rule_code).in("case_ref", part).order("id").range(x, y));
    for (const e of data) existing.add(`${String(e.case_ref).toLowerCase()}|${e.rule_code}|${String(e.item_code ?? "").toLowerCase()}|${e.review_date}|${e.result_date ?? ""}`);
  }
  const costLookup = await loadCostLookup(ctx.admin, org, [...uniq.values()].map((l) => l.item_code));
  const fresh = [...uniq.entries()].map(([k, l], i) => ({ k, l, row_no: rowOffset + i + 1 })).filter(({ k }) => !existing.has(k)).map(({ l, row_no }) => ({
    batch_id: batchId, source_row_no: row_no, organization_id: org, cost_type: classifyCostType({ group_code: (l as { group_code?: string | null }).group_code, item_code: l.item_code }, costLookup), review_date: l.order_date ?? l.result_date ?? today, result_date: l.result_date ?? null, department_id: l.department ? deptByName.get((translateDeptCode(l.department, deptCodes) ?? "").trim().toLowerCase()) ?? null : null,
    case_ref: l.case_ref, patient_code: l.patient_code ? String(l.patient_code).slice(0, 60) : null, issue_type, risk_level: "MEDIUM", amount_at_risk: amountOf(l), ...(hasLineAmount ? { line_amount: lineRefundBase(l) } : {}), description: desc, source: "IMPORT", source_file: sourceFile, rule_code, item_code: l.item_code, item_name: l.item_name,
    created_by: ctx.user.id, updated_by: ctx.user.id, ordering_staff_code: l.ordering_staff, performing_staff_code: l.performing_staff,
  }));
  let inserted = 0;
  for (const part of chunks(fresh, 500)) {
    const { error } = await ctx.admin.from("bhyt_review_findings").insert(part);
    if (error) return NextResponse.json({ error: error.message, inserted }, { status: 400 });
    inserted += part.length;
  }
  await bhytAudit(ctx.admin, ctx.user.id, org, "BHYT_REVIEW_IMPORT_INSURER", null, { ...summary, inserted, duplicates: uniq.size - fresh.length }, "Nhập danh sách BHXH nêu sai sót để theo dõi giải trình.");
  return NextResponse.json({ ...summary, inserted, duplicates: uniq.size - fresh.length });
}

/** Tiền của một dòng chi phí: cột tiền xuất toán/BHYT từ chối (file BHXH) → thành tiền (ưu tiên THANH_TIEN_BH) → đơn giá × số lượng.
 * Cột tiền theo giá bệnh viện (THANH_TIEN_BV, DON_GIA_BV) không phải tiền BHYT nên không dùng. */
function lineRefundBase(l: { amount: number | null; refused_amount?: number | null; unit_price: number | null; quantity: number | null; amount_basis?: string; unit_price_basis?: string }): number | null {
  const amount = l.amount_basis === "BV" ? null : l.amount;
  const byPrice = l.unit_price !== null && l.quantity !== null && l.quantity > 0 && l.unit_price_basis !== "BV" ? l.unit_price * l.quantity : null;
  const a = l.refused_amount ?? amount ?? byPrice;
  return a === null || !Number.isFinite(a) ? null : Math.round(a);
}
