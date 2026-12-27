import { verifyAndMergeParts } from "@/lib/bhyt-evidence-token";
import { getServerSupabaseSecret } from "@/lib/env";
import { NextResponse } from "next/server";
import { clean } from "@/lib/bhyt-review";
import { BATCH_KINDS, OBJECT_TYPES, PERIOD_OPTIONAL, isPeriod } from "@/lib/bhyt-batches";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { groupByLine } from "@/lib/bhyt-line-groups";
import { batchHasRefund, isDataWarning, refundRows, refundSummary } from "@/lib/bhyt-refund";
import { buildRunReport } from "@/lib/bhyt-run-report";
import { withDefaultSettings } from "@/lib/bhyt-rule-defaults";
import { sanitizeXmlFieldSummary } from "@/lib/bhyt-xml-field-summary";
import { sanitizeClinicalIndicators } from "@/lib/bhyt-clinical-indicators";

// Danh sách lô nhập (kèm số ca) — người xem theo khoa chỉ thấy lô có ca của khoa mình (qua số ca đã lọc theo phạm vi).
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  if (!ctx.scope.all) return NextResponse.json({ ok: true, batches: [] });
  const id = clean(new URL(request.url).searchParams.get("id"));
  let batches: any[];
  const BASE_COLS = "id,kind,label,period,source_file,object_type,rows_checked,created_at";
  const loadBatchCols = (cols: string) => fetchAllRows<any>("danh sách lô nhập", (x, y) => ctx.admin.from("bhyt_import_batches").select(cols).eq("organization_id", ctx.organizationId).order("created_at", { ascending: false }).order("id").range(x, y));
  const loadBatches = (withReport: boolean) => fetchAllRows<any>("danh sách lô nhập", (x, y) => ctx.admin.from("bhyt_import_batches").select(withReport ? `${BASE_COLS},run_report` : BASE_COLS).eq("organization_id", ctx.organizationId).order("created_at", { ascending: false }).order("id").range(x, y));
  // run_report chỉ có sau khi áp migration 20261213000005; chưa có → tải lại không cột đó (lô cũ vẫn hiển thị).
  // Hạn trả BHXH (response_due_date) chỉ có sau migration 20261217000003; chưa có → bỏ cột đó, lô vẫn hiển thị.
  // Duyệt xuất toán (refund_approved_*) chỉ có sau migration 20261218000001; chưa có → bỏ các cột đó, lô vẫn hiển thị (chưa duyệt).
  try { try { try { batches = await loadBatchCols(`${BASE_COLS},run_report,response_due_date,refund_approved_at,refund_approved_amount,refund_approved_lines`); } catch { batches = await loadBatchCols(`${BASE_COLS},run_report,response_due_date`); } } catch { try { batches = await loadBatches(true); } catch { batches = await loadBatches(false); } } }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được danh sách lô nhập." }, { status: 400 }); }
  const counts = await Promise.all(batches.map(async (b) => { const { count } = await ctx.admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("batch_id", b.id); return count ?? 0; }));
  // Số dòng file gốc có phát hiện (mỗi dòng gom mọi phát hiện của nó) — con số hiện trên sổ khi xem theo dòng.
  const lineCounts = await Promise.all(batches.map(async (b, i) => {
    if (!counts[i]) return 0;
    try {
      const load = (cols: string) => fetchAllRows<any>("dòng của lô", (x, y) => ctx.admin.from("bhyt_review_findings").select(cols).eq("organization_id", ctx.organizationId).eq("batch_id", b.id).order("id").range(x, y));
      const base = "id,batch_id,line_id,case_ref,item_code,review_date,status,amount_at_risk,rule_code";
      // Lựa chọn xuất toán (refund_decision, line_amount) chỉ có sau migration 20261218000001.
      let rs: any[], hasRefund = true;
      try { rs = await load(`${base},refund_decision,line_amount`); } catch { rs = await load(base); hasRefund = false; }
      const gs = groupByLine(rs);
      // Dòng có cảnh báo dữ liệu (DQ_*) và dòng có lỗi khác: hai nhóm xem riêng trên sổ (một dòng có cả hai thì ở cả hai nhóm).
      const data_lines = groupByLine(rs.filter((r: any) => isDataWarning(r.rule_code))).length, main_lines = groupByLine(refundRows(rs)).length;
      return { lines: gs.length, data_lines, main_lines, open: gs.filter((g) => g.rows.some((r: any) => r.status === "OPEN")).length, refund: hasRefund && batchHasRefund(b.kind) ? refundSummary(rs) : null };
    }
    catch { return null; }
  }));
  // open_line_count: số dòng còn ít nhất một lỗi "Mới phát hiện" (chưa giải trình/chưa xử lý) — để biết lô nào còn việc.
  const out = batches.map((b, i) => { const lc = lineCounts[i]; return { ...b, finding_count: counts[i], line_count: lc === 0 ? 0 : lc?.lines ?? null, data_line_count: lc === 0 ? 0 : lc?.data_lines ?? null, main_line_count: lc === 0 ? 0 : lc?.main_lines ?? null, open_line_count: lc === 0 ? 0 : lc?.open ?? null, refund: lc === 0 ? (batchHasRefund(b.kind) ? refundSummary([]) : null) : lc?.refund ?? null }; });
  // Nhóm lỗi trong một lô (mỗi sheet BHXH / mỗi quy tắc là một nhóm), theo thứ tự dòng đầu tiên của nhóm trong file.
  let groups: { rule_code: string | null; n: number; amount: number; first_row: number }[] | undefined;
  if (id) {
    const map = new Map<string, { rule_code: string | null; n: number; amount: number; first_row: number }>();
    let part: any[];
    try { part = await fetchAllRows<any>("phát hiện của lô", (x, y) => ctx.admin.from("bhyt_review_findings").select("rule_code,amount_at_risk,source_row_no").eq("organization_id", ctx.organizationId).eq("batch_id", id).order("source_row_no").order("id").range(x, y)); }
    catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được phát hiện của lô." }, { status: 400 }); }
    for (const r of part) { const k = r.rule_code ?? ""; const g = map.get(k) ?? { rule_code: r.rule_code, n: 0, amount: 0, first_row: r.source_row_no ?? 0 }; g.n++; g.amount += r.amount_at_risk ?? 0; map.set(k, g); }
    groups = [...map.values()].sort((a, b) => a.first_row - b.first_row);
  }
  return NextResponse.json({ ok: true, batches: out, groups });
}

// Tạo một lô nhập (một file = một lô) trước khi ghi ca.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const kind = clean(b.kind);
  const label = clean(b.label).slice(0, 120);
  const period = clean(b.period) || null;
  const objectType = clean(b.object_type) || null;
  if (!(BATCH_KINDS as readonly string[]).includes(kind)) return NextResponse.json({ error: "Chọn loại nhập: tự kiểm tra, BHXH gửi trước, chuyên đề, giám định quý, thanh tra hoặc khác." }, { status: 400 });
  if (!label) return NextResponse.json({ error: "Nhập tên lô (ví dụ: Giám định quý 3/2026)." }, { status: 400 });
  if (period !== null && !isPeriod(period)) return NextResponse.json({ error: "Quý không hợp lệ." }, { status: 400 });
  if (!(PERIOD_OPTIONAL as readonly string[]).includes(kind) && !period) return NextResponse.json({ error: "Chọn quý cho lô chuyên đề/giám định quý/thanh tra." }, { status: 400 });
  if (objectType !== null && !(OBJECT_TYPES as readonly string[]).includes(objectType)) return NextResponse.json({ error: "Loại chi phí không hợp lệ." }, { status: 400 });
  const sourceFile = clean(b.source_file).split(/[\\/]/).pop()!.slice(0, 200) || null;
  const { data, error } = await ctx.admin.from("bhyt_import_batches").insert({ organization_id: ctx.organizationId, kind, label, period, source_file: sourceFile, object_type: objectType, created_by: ctx.user.id }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, data.id, "BHYT_BATCH_CREATE", null, { kind, label, period, source_file: sourceFile, object_type: objectType }, "Tạo lô nhập sổ rà soát BHYT.");
  return NextResponse.json({ ok: true, id: data.id });
}

// Ghi số dòng đã kiểm (tự kiểm tra: "đã kiểm N dòng, phát hiện M ca").
export async function PATCH(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const id = clean(b.id);
  // Đặt/xóa hạn trả file giải trình cho BHXH của lô (ngày theo công văn/biên bản; để trống nếu chưa có).
  if (b.response_due_date !== undefined) {
    const id0 = clean(b.id);
    const due = b.response_due_date === null || b.response_due_date === "" ? null : clean(b.response_due_date);
    if (!id0 || (due !== null && !/^\d{4}-\d{2}-\d{2}$/.test(due))) return NextResponse.json({ error: "Ngày hạn trả không hợp lệ." }, { status: 400 });
    const { data: old } = await ctx.admin.from("bhyt_import_batches").select("id,response_due_date").eq("id", id0).eq("organization_id", ctx.organizationId).maybeSingle();
    if (!old) return NextResponse.json({ error: "Không tìm thấy lô nhập, hoặc máy chủ chưa có cột hạn trả (chưa cập nhật cơ sở dữ liệu)." }, { status: 404 });
    const { error } = await ctx.admin.from("bhyt_import_batches").update({ response_due_date: due }).eq("id", id0).eq("organization_id", ctx.organizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await bhytAudit(ctx.admin, ctx.user.id, id0, "BHYT_BATCH_DUE_DATE", { response_due_date: old.response_due_date ?? null }, { response_due_date: due }, "Đặt hạn trả file giải trình cho BHXH.");
    return NextResponse.json({ ok: true });
  }
  const hasRows = b.rows_checked !== undefined && b.rows_checked !== null;
  const rows = Math.floor(Number(b.rows_checked));
  if (!id || (hasRows && (!Number.isFinite(rows) || rows < 0)) || (!hasRows && !(b.integrity && typeof b.integrity === "object"))) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  if (hasRows) {
    const { error } = await ctx.admin.from("bhyt_import_batches").update({ rows_checked: rows }).eq("id", id).eq("organization_id", ctx.organizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  // Phạm vi kiểm tra theo lô: máy chủ TỰ dựng báo cáo (không tin báo cáo do trình duyệt gửi), chỉ nhận số đếm theo quy tắc + độ phủ. Cột chưa có (chưa áp migration) → bỏ qua, lô vẫn lưu bình thường.
  let runReportSaved = false;
  if (b.by_rule && typeof b.by_rule === "object") {
    const byRule: Record<string, number> = {};
    for (const [k, v] of Object.entries(b.by_rule as Record<string, unknown>)) { const n = Number(v); if (Number.isFinite(n) && n > 0 && k.length < 80) byRule[k] = Math.floor(n); }
    // Bằng chứng KHÔNG lấy từ số liệu trình duyệt tự khai: chỉ nhận các phần do máy chủ ký, xác minh chữ ký + tổ chức + trùng lặp, rồi cộng gộp tại đây.
    let ver: ReturnType<typeof verifyAndMergeParts> | null = null;
    try { ver = Array.isArray(b.parts) && b.parts.length ? verifyAndMergeParts(getServerSupabaseSecret(), ctx.organizationId, b.parts, id) : null; } catch { ver = null; }
    const evaluated = ver ? ver.evidence : {};
    if (ver) { for (const k of Object.keys(byRule)) delete byRule[k]; for (const [k, n] of Object.entries(ver.byRule)) if (n > 0) byRule[k] = Math.floor(n); }
    const cov = b.coverage && typeof b.coverage === "object" ? (b.coverage as { reference_missing?: unknown; insufficient_data?: unknown }) : null;
    const arr = <T,>(x: unknown, ok: (v: any) => boolean): T[] => (Array.isArray(x) ? (x as any[]).filter(ok).slice(0, 200) : []) as T[];
    const coverage = {
      reference_missing: arr<{ rule_codes: string[]; reason: string }>(cov?.reference_missing, (g) => Array.isArray(g?.rule_codes) && typeof g?.reason === "string").map((g) => ({ rule_codes: g.rule_codes.map(String).slice(0, 100), reason: g.reason.slice(0, 500) })),
      insufficient_data: arr<{ key: string; count: number; reason: string }>(cov?.insufficient_data, (d) => typeof d?.key === "string" && Number.isFinite(Number(d?.count))).map((d) => ({ key: d.key.slice(0, 80), count: Number(d.count), reason: String(d.reason ?? "").slice(0, 500) })),
    };
    const ig = b.integrity && typeof b.integrity === "object" ? (b.integrity as { complete?: unknown; reason?: unknown }) : null;
    let integrity = ig ? { complete: ig.complete === true, ...(typeof ig.reason === "string" ? { reason: ig.reason.slice(0, 500) } : {}) } : undefined;
    // Máy chủ đối soát lại với các phần đã ký: chỉ có thể HẠ "đầy đủ" xuống "chưa đủ", không bao giờ nâng lên.
    const downgrade = (reason: string) => { integrity = { complete: false, reason }; };
    if (!ver) downgrade("Không có bằng chứng thực thi đã ký của máy chủ cho lần nhập này (lô nhập bằng phiên bản cũ hoặc bị can thiệp).");
    else if (ver.rejected > 0) downgrade(`${ver.rejected} phần bằng chứng không hợp lệ (sai chữ ký/tổ chức/bộ đếm mâu thuẫn).`);
    else if (!ver.localComplete) downgrade(`Máy chủ chỉ nhận đủ ${ver.localParts}/${ver.localTotal || "?"} phần dữ liệu cục bộ.`);
    else if (!ver.crossComplete) downgrade("Máy chủ chưa nhận đủ các phần kiểm tra liên người bệnh.");
    else if (ver.configHashes.length > 1) downgrade("Cấu hình/danh mục thay đổi giữa các phần của lần nhập; cần nhập lại.");
    let st: { rule_code: string; enabled: boolean }[];
    // Không đọc đủ danh sách quy tắc đang tắt thì KHÔNG lưu báo cáo (tránh báo cáo coi quy tắc đã tắt là đã chạy).
    try { st = await fetchAllRows<{ rule_code: string; enabled: boolean }>("cấu hình quy tắc", (a, c) => ctx.admin.from("bhyt_review_rule_settings").select("rule_code,enabled").eq("organization_id", ctx.organizationId).order("rule_code").range(a, c)); }
    catch { return NextResponse.json({ ok: true, run_report_saved: false }); }
    // Dấu vết danh mục dùng cho kiểm tra (số bản ghi tại thời điểm lưu) — ghi vào ảnh chụp cấu hình của báo cáo.
    const catalog: Record<string, number> = {};
    for (const t of ["technique_source_records", "technique_department_approvals", "bhyt_vtyt_catalog"]) { const r = await ctx.admin.from(t).select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId); if (!r.error && r.count !== null) catalog[t] = r.count; }
    const report = buildRunReport({ byRule, coverage, disabledRules: withDefaultSettings(st as { rule_code: string; enabled: boolean }[]).filter((x) => x.enabled === false).map((x) => x.rule_code), integrity, evaluated, inconsistentRules: ver?.inconsistentRules ?? [], xmlFields: sanitizeXmlFieldSummary(b.xml_fields), config: { hashes: ver?.configHashes ?? [], catalog }, commit: process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || "unknown" });
    // Tên sheet của file (chỉ để hiển thị "tên sheet – dòng" trên sổ): danh sách chuỗi, giới hạn số lượng/độ dài.
    const sheets = Array.isArray(b.sheets) ? (b.sheets as unknown[]).slice(0, 100).map((x) => String(x ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 100)) : [];
    // Chỉ số quản trị lâm sàng (số đếm theo hồ sơ, tính tại trình duyệt): làm sạch theo định nghĩa trên máy chủ, không nhận nhãn hay chuỗi tự do.
    const clinical = sanitizeClinicalIndicators(b.clinical);
    const r2 = await ctx.admin.from("bhyt_import_batches").update({ run_report: { ...report, ...(sheets.length ? { sheets } : {}), ...(clinical ? { clinical } : {}) } }).eq("id", id).eq("organization_id", ctx.organizationId);
    runReportSaved = !r2.error;
  }
  return NextResponse.json({ ok: true, run_report_saved: runReportSaved });
}

// Xóa MỘT lô nhập: chỉ xóa dữ liệu vận hành của đúng lô này (các phát hiện có batch_id đó + chính dòng lô), trong đúng tổ chức.
// KHÔNG đụng tới danh mục dùng chung/cấu hình (quy tắc, mã khoa, danh mục tham chiếu, cài đặt quy tắc) hay lô/dữ liệu của tổ chức khác. Cần quyền quản lý và phạm vi toàn viện; phải gửi confirm = đúng tên lô.
export async function DELETE(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  if (!ctx.scope.all) return NextResponse.json({ error: "Chỉ người có phạm vi toàn viện mới được xóa lô nhập." }, { status: 403 });
  const b = await request.json().catch(() => ({}));
  const id = clean(b.id);
  if (!id) return NextResponse.json({ error: "Thiếu mã lô." }, { status: 400 });
  const { data: batch } = await ctx.admin.from("bhyt_import_batches").select("id,label,kind,period,source_file").eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!batch) return NextResponse.json({ error: "Không tìm thấy lô nhập." }, { status: 404 });
  if (clean(b.confirm) !== String(batch.label)) return NextResponse.json({ error: "Gõ đúng tên lô để xác nhận xóa." }, { status: 400 });
  const { count } = await ctx.admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("batch_id", id);
  await bhytAudit(ctx.admin, ctx.user.id, id, "BHYT_BATCH_DELETE", { label: batch.label, kind: batch.kind, period: batch.period, source_file: batch.source_file, findings: count ?? 0 }, null, "Xóa lô nhập sổ rà soát BHYT (chỉ dữ liệu vận hành của lô).");
  // Một câu lệnh DUY NHẤT xóa dòng lô: khóa ngoại bhyt_review_findings.batch_id là ON DELETE CASCADE (đã kiểm tra trên CSDL sống: confdeltype = 'c'),
  // nên phát hiện của lô bị xóa cùng giao dịch → không thể rơi vào trạng thái "đã xóa phát hiện nhưng còn dòng lô" hoặc ngược lại.
  const delBatch = await ctx.admin.from("bhyt_import_batches").delete().eq("id", id).eq("organization_id", ctx.organizationId).select("id");
  if (delBatch.error) return NextResponse.json({ error: "Không xóa được lô; dữ liệu được giữ nguyên." }, { status: 400 });
  if (!delBatch.data?.length) return NextResponse.json({ error: "Không tìm thấy lô nhập." }, { status: 404 });
  return NextResponse.json({ ok: true, deleted_findings: count ?? 0 });
}
