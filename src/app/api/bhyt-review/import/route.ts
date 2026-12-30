import { srcRowOfLineId } from "@/lib/bhyt-line-groups";
import { NextResponse } from "next/server";
import { classifyCostType, loadCostLookup } from "@/lib/bhyt-cost-type";
import readXlsxFile from "read-excel-file/node";
import { csvToRows } from "@/lib/xlsx-rows";
import { MAX_SOURCE_ROWS } from "@/lib/technique-sources";
import { flaggedIssueType, flaggedRuleCode, parseFlaggedLines } from "@/lib/bhyt-review-engine";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { loadDeptCodeMap, translateDeptCode } from "@/lib/bhyt-department-codes";
import { fetchAllRows, mapLimit } from "@/lib/bhyt-async";
import { PARTIAL_CASE_BATCH_KINDS, PARTIAL_CASE_REASON, type BatchKind } from "@/lib/bhyt-batches";
import { evaluateReviewRows } from "@/lib/bhyt-review-evaluate";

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

  const evaluated = await evaluateReviewRows(ctx, rows, param, { partialCases, batchId, mark });
  if ("response" in evaluated) return evaluated.response;
  const { lines, drafts, summary, deptByName, resolvePractitioner, org } = evaluated;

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
