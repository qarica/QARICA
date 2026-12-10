import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { parseExclusionSheets, parseRuleWorkbook } from "@/lib/bhyt-review-engine";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const LEGACY_SOURCE_REF = "WORKBOOK";

// Nạp quy tắc ICD chỉ định / chống chỉ định từ file Excel hướng dẫn (cột tên DVKT/thuốc + cột ICD). Mỗi file có nguồn riêng (WORKBOOK:<tên file>):
// nạp lại cùng file thì thay quy tắc của file đó, KHÔNG xóa quy tắc của file khác (vd file DVKT và file thuốc). Quy tắc khai tay (theo mã) không bị đụng tới. Các quy tắc chỉ dùng để CẢNH BÁO, không tự xuất toán.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const form = await request.formData().catch(() => null);
  const mode = String(form?.get("mode") ?? "preview");
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
  const SOURCE_REF = `WORKBOOK:${file.name.slice(0, 80)}`;
  if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File vượt quá 10MB." }, { status: 400 });
  if (!file.name.toLowerCase().endsWith(".xlsx")) return NextResponse.json({ error: "Chỉ nhận file .xlsx." }, { status: 400 });
  let sheets: { name: string; rows: unknown[][] }[];
  try {
    const parsed = (await readXlsxFile(Buffer.from(await file.arrayBuffer()))) as unknown as { sheet: string; data: unknown[][] }[];
    sheets = parsed.map((s) => ({ name: s.sheet, rows: s.data }));
  } catch { return NextResponse.json({ error: "Không đọc được file Excel." }, { status: 400 }); }
  const { rules, sheets: report } = parseRuleWorkbook(sheets);
  const ex = parseExclusionSheets(sheets);
  if (!rules.length && !ex.pairs.length) return NextResponse.json({ error: "Không tìm thấy sheet có cột tên DVKT + cột ICD, hoặc sheet DVKT không thanh toán đồng thời.", sheets: report }, { status: 400 });
  const summary = { exclusion_pairs: ex.pairs.length, total: rules.length, allow: rules.filter((r) => r.rule_type === "ALLOW").length, deny: rules.filter((r) => r.rule_type === "DENY").length, services: new Set(rules.map((r) => r.item_name_key ?? r.item_code)).size, sheets: report };
  if (mode !== "commit") return NextResponse.json({ ok: true, preview: true, ...summary });
  const org = ctx.organizationId;
  const del = await ctx.admin.from("bhyt_review_rules").delete().eq("organization_id", org).in("source_ref", [LEGACY_SOURCE_REF, SOURCE_REF]);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  if (ex.pairs.length) {
    const d2 = await ctx.admin.from("bhyt_review_exclusions").delete().eq("organization_id", org).in("source_ref", [LEGACY_SOURCE_REF, SOURCE_REF]);
    if (d2.error) return NextResponse.json({ error: d2.error.message }, { status: 400 });
    const exRows = ex.pairs.map((p) => ({ organization_id: org, code_a: p.code_a, code_b: p.code_b, source_ref: SOURCE_REF, created_by: ctx.user.id }));
    for (let i = 0; i < exRows.length; i += 500) { const ins = await ctx.admin.from("bhyt_review_exclusions").insert(exRows.slice(i, i + 500)); if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 }); }
  }
  if (!rules.length) { await bhytAudit(ctx.admin, ctx.user.id, org, "BHYT_REVIEW_RULES_IMPORT", null, summary, "Nạp cặp DVKT không thanh toán đồng thời."); return NextResponse.json({ ok: true, ...summary }); }
  const rows = rules.map((r) => ({ organization_id: org, item_code: r.item_code, item_name: r.item_name, item_name_key: r.item_name_key, rule_type: r.rule_type, icd_prefix: r.icd_prefix, basis: r.basis, source_ref: SOURCE_REF, created_by: ctx.user.id }));
  for (let i = 0; i < rows.length; i += 500) {
    const ins = await ctx.admin.from("bhyt_review_rules").insert(rows.slice(i, i + 500));
    if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, org, "BHYT_REVIEW_RULES_IMPORT", null, summary, "Nạp quy tắc ICD từ file hướng dẫn.");
  return NextResponse.json({ ok: true, ...summary });
}
