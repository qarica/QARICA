import {audit} from "@/lib/tt23-control";
import { invalidateTechniqueAggregates } from "@/lib/technique-cache";
import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { requireApiPermission } from "@/lib/api-auth";
import { csvToRows } from "@/lib/xlsx-rows";
import { findHeaderRow, findColumns, MAX_SOURCE_ROWS, REFERENCE_TARGETS, SOURCE_TARGETS, SOURCE_TARGET_LABEL, parseSourceRows, type SourceTarget } from "@/lib/technique-sources";
import { loadApprovedKeys, loadHisImportState, loadHisRecords, techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";
import { diffHisImport, type HisDiff } from "@/lib/technique-his-lines";
import { parsePracticeScopeWorkbook } from "@/lib/practice-scope";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const BATCH = 1000;

// Import một nguồn đối chiếu từ file Excel/CSV (multipart: file, target, mode=preview|commit).
// Phụ lục 1/2 và ánh xạ mã là dữ liệu dùng chung => technique_reference.manage (SYSTEM_ADMIN); 3 nguồn của bệnh viện => technique_catalog.manage.
// Chỉ thêm/cập nhật theo mã, không xóa dòng nào.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const target = String(form?.get("target") ?? "") as SourceTarget;
  if (!(SOURCE_TARGETS as readonly string[]).includes(target)) return NextResponse.json({ error: "Loại nguồn không hợp lệ." }, { status: 400 });
  const isReference = REFERENCE_TARGETS.includes(target);

  let admin: ReturnType<typeof createAdminClient>;
  let userId: string;
  let organizationId = "";
  if (isReference) {
    const auth = await requireApiPermission("technique_reference.manage");
    if (!auth.ok) return auth.response;
    admin = createAdminClient();
    userId = auth.user.id;
  } else {
    const ctx = await techniqueApiContext("technique_catalog.manage");
    if (!ctx.ok) return ctx.response;
    admin = ctx.admin;
    userId = ctx.user.id;
    organizationId = ctx.organizationId;
  }

  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
  if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File vượt quá 10MB." }, { status: 400 });
  // File Excel có thể nhiều sheet (vd File A/B có sheet tóm tắt + danh sách): đọc hết, cho chọn sheet; mặc định lấy sheet đầu tiên đọc được.
  let sheets: { sheet: string; data: unknown[][] }[];
  try {
    const name = file.name.toLowerCase();
    sheets = name.endsWith(".csv")
      ? [{ sheet: "CSV", data: csvToRows(await file.text(), true) as unknown[][] }]
      : ((await readXlsxFile(Buffer.from(await file.arrayBuffer()))) as unknown as { sheet: string; data: unknown[][] }[]);
  } catch {
    return NextResponse.json({ error: "Không đọc được file. Dùng .xlsx hoặc .csv." }, { status: 400 });
  }
  const wanted = String(form?.get("sheet") ?? "");
  let chosen = wanted ? sheets.find((s) => s.sheet === wanted) : sheets.find((s) => !parseSourceRows(target, s.data).error);
  chosen = chosen ?? sheets[0];
  if (!chosen) return NextResponse.json({ error: "File không có sheet nào." }, { status: 400 });
  // Phạm vi hành nghề: mỗi sheet là một chức danh/chuyên khoa nên đọc toàn bộ workbook thay vì một sheet.
  if (target === "PRACTICE_SCOPE") {
    const ps = parsePracticeScopeWorkbook(sheets);
    if (!ps.items.length) return NextResponse.json({ error: "Không nhận ra sheet phạm vi hành nghề nào (cần cột DANH MỤC KỸ THUẬT).", sheets: sheets.map((s) => s.sheet) }, { status: 400 });
    const columns = ["profession", "specialty", "appendix", "tt43_code", "name", "level"];
    if (String(form?.get("mode") ?? "commit") === "preview") return NextResponse.json({ ok: true, preview: true, sheets: sheets.map((s) => s.sheet), sheet: "(tất cả)", columns, total: ps.items.length, skipped: ps.skipped, sample: ps.items.slice(0, 5) });
    let ins = 0, upd = 0;
    for (let i = 0; i < ps.items.length; i += BATCH) {
      const res = await admin.rpc("qlcl_practice_scope_upsert_v1", { p_rows: ps.items.slice(i, i + BATCH) });
      if (res.error) return NextResponse.json({ error: res.error.message, inserted: ins, updated: upd }, { status: 400 });
      const row = (res.data as any[])?.[0] ?? {};
      ins += Number(row.inserted ?? 0); upd += Number(row.updated ?? 0);
    }
    await techniqueAudit(admin, userId, "practice_scope_items", "00000000-0000-0000-0000-000000000000", "PRACTICE_SCOPE_IMPORT", null, { file: file.name, inserted: ins, updated: upd, skipped: ps.skipped }, "Import danh mục phạm vi hành nghề TT 32/2023.");
    invalidateTechniqueAggregates(organizationId);
    return NextResponse.json({ ok: true, inserted: ins, updated: upd, missing: 0, skipped: ps.skipped, outOfScope: 0 });
  }
  const rows = chosen.data;
  if (rows.length > MAX_SOURCE_ROWS + 1) return NextResponse.json({ error: `Mỗi lần import tối đa ${MAX_SOURCE_ROWS} dòng.` }, { status: 400 });

  const parsed = parseSourceRows(target, rows);
  const sheetNames = sheets.map((s) => s.sheet);
  if (parsed.error) return NextResponse.json({ error: parsed.error, columns: parsed.columns, sheets: sheetNames, sheet: chosen.sheet }, { status: 400 });
  if (target === "MAPPING") {
    const fields = ["pl1_code","pl2_code"];
    const header = findHeaderRow(rows, fields);
    const col = findColumns(rows[header], fields);
    const numeric = rows.slice(header+1).filter(row => typeof row[col.pl1_code] === "number").length;
    if (numeric) return NextResponse.json({columns:parsed.columns,sheets:sheetNames,sheet:chosen.sheet,
      error: numeric + " dòng có mã PL1 dạng số. Hãy lấy lại mã dạng văn bản từ bảng gốc để tránh nhầm 1.10 với 1.1."}, {status:400});
  }
  const isPreview = String(form?.get("mode") ?? "commit") === "preview";
  let control: {message:string;blocked:boolean}|undefined;
  if(target==="PL1"||target==="PL2"){
    const app=target==="PL1"?1:2;
    const {data,error}=await admin.rpc("qarica_tt23_control_v1",{p_app:app,p_original_only:true});
    if(error||!data?.source)return NextResponse.json({error:"Không đọc được bảng gốc. Chưa nhập dữ liệu."},{status:503});
    const col=findColumns(rows[0],["code","name","chapter","technique_class"]);
    const numeric=app===1?rows.slice(1).filter(r=>typeof r[col.code]==="number").length:0;
    const result=audit(app,data.source,parsed.records.map(r=>[String(r.code),String(r.name),r.chapter?String(r.chapter):null]));
    const blocked=Boolean(numeric||result.extra||result.duplicates);
    const first=result.issues.filter(r=>/Ngoài bảng|Trùng mã|số 0/.test(r[3])).slice(0,5).map(r=>r[2]+" ("+r[3]+")");
    const message=[
      target+" · Khớp mã "+result.matched+"/"+result.expected+".",
      result.missing?"Thiếu "+result.missing+" mã so với toàn bảng. Chỉ cập nhật các dòng có trong tệp, không xóa dòng khác.":"",
      "Ngoài bảng "+result.extra+" · Trùng "+result.duplicates+" · Khác tên "+result.nameDiff+" · "+(col.chapter===undefined?"Không có cột chương":"Khác chương "+result.chapterDiff)+".",
      numeric?numeric+" dòng PL1 dạng số có nguy cơ mất số 0 cuối. Dùng mã văn bản từ nguồn gốc.":"",
      first.join(", "),blocked?"Chưa thể nhập. Kiểm tra lại mã trong tệp theo phụ lục gốc TT23.":"Bảng gốc đối chiếu được giữ nguyên."
    ].filter(Boolean).join(" ");
    control={message,blocked};
    if(blocked&&!isPreview)return NextResponse.json({error:message},{status:400});
  }
  // File HIS: so với dữ liệu đang có để biết trước dòng nào sẽ đổi mã/giá, nhất là dòng đã sửa trên QARICA sau lần nhập HIS gần nhất.
  let hisDiff: HisDiff | null = null;
  if (target === "HIS") {
    const [existing, state, approved] = await Promise.all([loadHisRecords(admin, organizationId), loadHisImportState(admin, organizationId), loadApprovedKeys(admin, organizationId)]);
    if (existing.error || approved.error) return NextResponse.json({ error: existing.error ?? approved.error }, { status: 400 });
    hisDiff = diffHisImport(existing.rows, parsed.records, { lastImportAt: state.lastImportAt, keptCodes: state.keptCodes, inScope: (k) => !approved.keys.size || approved.keys.has(k) });
  }
  if (isPreview) {
    return NextResponse.json({ ok: true, preview: true, sheets: sheetNames, sheet: chosen.sheet, columns: parsed.columns, total: parsed.records.length, skipped: parsed.skipped, sample: parsed.records.slice(0, 5), control, hisDiff });
  }
  // Giữ nguyên dòng đã sửa trên QARICA: bỏ cả dòng đó khỏi lần nhập (mặc định giữ nếu người dùng không chọn khác).
  const keepEdited = target === "HIS" && String(form?.get("keep_edited") ?? "1") !== "0";
  const keptCodes = keepEdited && hisDiff ? hisDiff.editedCodes : [];
  if (keptCodes.length) {
    const keep = new Set(keptCodes);
    parsed.records = parsed.records.filter((r) => !keep.has(String(r.code ?? "").trim().toLowerCase()));
  }

  let inserted = 0, updated = 0, missing = 0, outOfScope = 0;
  for (let i = 0; i < parsed.records.length; i += BATCH) {
    const chunk = parsed.records.slice(i, i + BATCH);
    const res = target === "MAPPING" ? await admin.rpc("qlcl_technique_upsert_mappings_v1", { p_rows: chunk })
      : target === "SHARED_CODES" ? await admin.rpc("qlcl_technique_upsert_shared_v1", { p_rows: chunk, p_user: userId })
      : isReference ? await admin.rpc("qlcl_technique_upsert_reference_v1", { p_appendix: target === "PL1" ? 1 : 2, p_rows: chunk, p_user: userId })
      : await admin.rpc("qlcl_technique_upsert_sources_v1", { p_organization_id: organizationId, p_source: target, p_rows: chunk, p_user: userId });
    if (res.error) return NextResponse.json({ error: res.error.message, inserted, updated }, { status: 400 });
    const row = (res.data as any[])?.[0] ?? {};
    if (target === "MAPPING") { inserted += Number(row.linked ?? 0); missing += Number(row.missing ?? 0); }
    else {
      inserted += Number(row.inserted ?? 0); updated += Number(row.updated ?? 0);
      // HIS và bảng giá NQ chỉ giữ kỹ thuật thuộc danh sách BYT đã duyệt; phần còn lại bị hàm SQL bỏ qua (không lưu).
      if (target === "HIS" || target === "NQ_PRICE") outOfScope += Math.max(0, chunk.length - Number(row.inserted ?? 0) - Number(row.updated ?? 0));
    }
  }
  await techniqueAudit(admin, userId, "technique_source_records", organizationId || "00000000-0000-0000-0000-000000000000", "TECHNIQUE_SOURCE_IMPORT", null, { target, file: file.name, inserted, updated, missing, skipped: parsed.skipped, out_of_scope: outOfScope, ...(target === "HIS" ? { kept_codes: Array.from(new Set([...keptCodes, ...(hisDiff?.editedMissingCodes ?? [])])), overwritten_edited: keepEdited ? 0 : hisDiff?.editedChangedCount ?? 0 } : {}) }, `Import ${SOURCE_TARGET_LABEL[target]}.`);
  invalidateTechniqueAggregates(organizationId);
  return NextResponse.json({ ok: true, inserted, updated, missing, skipped: parsed.skipped, outOfScope, kept: keptCodes.length });
}
