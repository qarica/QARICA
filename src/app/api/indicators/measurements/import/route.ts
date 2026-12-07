import { readSheet } from "read-excel-file/node";
import { NextResponse } from "next/server";
import { INDICATOR_IMPORT_HEADERS, MAX_INDICATOR_IMPORT_ROWS, parseIndicatorRows, type EditableMeasurement } from "@/lib/indicator-bulk-import";
import writeXlsxFile from "write-excel-file/node";
import { rpcErrorMessage } from "@/lib/rpc-compat";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const WORKFLOW_RPC = "qlcl_indicator_measurement_transition_v1";

// Quyền giống nhập từng kỳ đo (indicators.enter hoặc indicators.manage). Danh sách kỳ đo mở lấy bằng client của người dùng nên vẫn theo RLS/phạm vi của họ.
async function context() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false as const, response: NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 }) };
  const [{ data: enter }, { data: manage }] = await Promise.all([
    supabase.rpc("has_permission", { p_permission_code: "indicators.enter" }),
    supabase.rpc("has_permission", { p_permission_code: "indicators.manage" }),
  ]);
  if (!enter && !manage) return { ok: false as const, response: NextResponse.json({ error: "Bạn chưa có quyền nhập số liệu chỉ số." }, { status: 403 }) };
  return { ok: true as const, supabase, userId: auth.user.id };
}

async function openMeasurements(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: meas } = await supabase
    .from("indicator_measurements")
    .select("record_id,period_start,period_end,workflow_status")
    .in("workflow_status", ["DRAFT", "RETURNED"])
    .limit(MAX_INDICATOR_IMPORT_ROWS);
  const rows = (meas ?? []) as { record_id: string; period_start: string | null; period_end: string | null; workflow_status: string }[];
  const ids = rows.map((r) => r.record_id);
  const { data: recs } = ids.length ? await supabase.from("records").select("id,record_code,title").in("id", ids) : { data: [] as any[] };
  const byId = new Map(((recs ?? []) as any[]).map((r) => [String(r.id), r]));
  return rows
    .map((m) => ({ ...m, rec: byId.get(String(m.record_id)) }))
    .filter((m) => m.rec?.record_code)
    .sort((a, b) => String(a.rec.record_code).localeCompare(String(b.rec.record_code)));
}

// Tải file mẫu: mỗi dòng là một kỳ đo đang mở của người dùng; chỉ cần điền Tử số + Mẫu số hoặc Giá trị đo.
export async function GET() {
  const ctx = await context();
  if (!ctx.ok) return ctx.response;
  const open = await openMeasurements(ctx.supabase);
  const headers = INDICATOR_IMPORT_HEADERS.map((h) => (h === "Mã kỳ đo" ? `${h} *` : h));
  const rows = open.map((m) => [String(m.rec.record_code), String(m.rec.title ?? ""), `${m.period_start ?? ""} → ${m.period_end ?? ""}`, "", "", "", ""]);
  const widths = [22, 48, 26, 12, 12, 14, 30];
  const body = rows.length ? rows.map((r) => r.map((c) => ({ value: String(c) }))) : [[{ value: "Hiện không có kỳ đo nào đang mở để nhập.", columnSpan: headers.length }]];
  const buf = await writeXlsxFile([{
    sheet: "Nhập số liệu",
    data: [
      [{ value: "Nhập số liệu chỉ số - điền Tử số + Mẫu số, hoặc Giá trị đo; không sửa cột Mã kỳ đo", fontWeight: "bold" as const, columnSpan: headers.length }],
      headers.map((h) => ({ value: h, fontWeight: "bold" as const, backgroundColor: "#E5E7EB", wrap: true })),
      ...body,
    ],
    columns: widths.map((width) => ({ width })),
    stickyRowsCount: 2,
  }]).toBuffer();
  return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": XLSX_CONTENT_TYPE, "Content-Disposition": 'attachment; filename="mau-nhap-so-lieu-chi-so.xlsx"', "Cache-Control": "no-store" } });
}

function parseCsv(text: string): string[][] {
  const first = text.split("\n")[0] || "";
  const delimiter = first.split(";").length > first.split(",").length ? ";" : ",";
  return text.split(/\r?\n/).filter((l) => l.length).map((line) => line.split(delimiter).map((c) => c.replace(/^"|"$/g, "")));
}

// mode=preview: chỉ kiểm tra từng dòng, KHÔNG ghi. mode=commit: lưu NHÁP các dòng hợp lệ (không tự gửi/xác minh - người nhập vẫn bấm Gửi ở từng kỳ đo).
export async function POST(request: Request) {
  const ctx = await context();
  if (!ctx.ok) return ctx.response;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const mode = String(form?.get("mode") || "preview");
  if (!(file instanceof File)) return NextResponse.json({ error: "Vui lòng chọn file." }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File trống hoặc quá 5 MB." }, { status: 400 });

  let sheet: unknown[][];
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    sheet = /\.csv$/i.test(file.name) ? parseCsv(buffer.toString("utf8").replace(/^﻿/, "")) : (await readSheet(buffer)).map((r) => r.map((c) => (c instanceof Date ? c.toISOString().slice(0, 10) : c)));
  } catch {
    return NextResponse.json({ error: "Không đọc được file. Hãy dùng file Excel (.xlsx) hoặc CSV theo mẫu." }, { status: 400 });
  }

  const open = await openMeasurements(ctx.supabase);
  const editable = new Map<string, EditableMeasurement>(open.map((m) => [String(m.rec.record_code).toLowerCase(), { recordId: m.record_id, code: String(m.rec.record_code) }]));
  const parsed = parseIndicatorRows(sheet, editable);
  if (parsed.missing.length) return NextResponse.json({ error: `Không thấy cột bắt buộc: ${parsed.missing.join(", ")}. Hãy dùng file mẫu.` }, { status: 400 });
  if (!parsed.results.length) return NextResponse.json({ error: "File không có dòng dữ liệu nào." }, { status: 400 });

  const valid = parsed.results.filter((r) => r.value);
  const summary = { total: parsed.results.length, valid: valid.length, invalid: parsed.results.length - valid.length, limit: MAX_INDICATOR_IMPORT_ROWS };
  const preview = parsed.results.map((r) => ({ rowNumber: r.rowNumber, code: r.code, errors: r.errors }));
  if (mode !== "commit") return NextResponse.json({ ok: true, mode: "preview", summary, rows: preview });
  if (!valid.length) return NextResponse.json({ error: "Không có dòng hợp lệ để lưu.", summary, rows: preview }, { status: 400 });

  // Mỗi dòng đi qua đúng RPC SAVE của luồng từng kỳ đo (cùng kiểm tra trạng thái/quyền ở CSDL); lỗi từng dòng được báo lại, không dừng cả file.
  const admin = createAdminClient();
  let saved = 0;
  const failed: { rowNumber: number; code: string; errors: string[] }[] = [];
  for (const r of parsed.results) {
    if (!r.value) continue;
    const { error } = await admin.rpc(WORKFLOW_RPC, {
      p_record_id: r.value.recordId,
      p_actor_user_id: ctx.userId,
      p_action: "SAVE",
      p_numerator: r.value.numerator,
      p_denominator: r.value.denominator,
      p_raw: r.value.raw,
      p_comment: r.value.comment,
      p_at: new Date().toISOString(),
    });
    if (error) failed.push({ rowNumber: r.rowNumber, code: r.code, errors: [rpcErrorMessage(error, "Không lưu được kỳ đo này.")] });
    else saved += 1;
  }
  const failedByRow = new Map(failed.map((f) => [f.rowNumber, f.errors]));
  const rows = preview.map((p) => (failedByRow.has(p.rowNumber) ? { ...p, errors: failedByRow.get(p.rowNumber)! } : p));
  return NextResponse.json({ ok: true, mode: "commit", imported: saved, summary: { ...summary, invalid: summary.invalid + failed.length }, rows });
}
