import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { parseExclusionSheets, parseRuleWorkbook } from "@/lib/bhyt-review-engine";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 10 * 1024 * 1024;


// Nạp quy tắc ICD chỉ định / chống chỉ định từ file Excel hướng dẫn (cột tên DVKT/thuốc + cột ICD). Mỗi file có nguồn riêng (WORKBOOK:<tên file>):
// nạp lại cùng file thì thay quy tắc của file đó, KHÔNG xóa quy tắc của file khác (vd file DVKT và file thuốc). Quy tắc khai tay (theo mã) không bị đụng tới. Các quy tắc chỉ dùng để CẢNH BÁO, không tự xuất toán.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const form = await request.formData().catch(() => null);
  const mode = String(form?.get("mode") ?? "preview");
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
  const SOURCE_REF = `WORKBOOK:${file.name}`;
  if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File vượt quá 10MB." }, { status: 400 });
  if (!file.name.toLowerCase().endsWith(".xlsx")) return NextResponse.json({ error: "Chỉ nhận file .xlsx." }, { status: 400 });
  let sheets: { name: string; rows: unknown[][] }[];
  try {
    const parsed = (await readXlsxFile(Buffer.from(await file.arrayBuffer()))) as unknown as { sheet: string; data: unknown[][] }[];
    sheets = parsed.map((s) => ({ name: s.sheet, rows: s.data }));
  } catch { return NextResponse.json({ error: "Không đọc được file Excel." }, { status: 400 }); }
  const { rules, sheets: report, invalidRangeAt } = parseRuleWorkbook(sheets);
  if (invalidRangeAt) return NextResponse.json({ error: `Khoảng ICD không hợp lệ tại ${invalidRangeAt}. Chưa thay đổi quy tắc.` }, { status: 400 });
  const ex = parseExclusionSheets(sheets);
  if (!rules.length && !ex.pairs.length) return NextResponse.json({ error: "Không tìm thấy sheet có cột tên DVKT + cột ICD, hoặc sheet DVKT không thanh toán đồng thời.", sheets: report }, { status: 400 });
  const summary = { exclusion_pairs: ex.pairs.length, total: rules.length, allow: rules.filter((r) => r.rule_type === "ALLOW").length, deny: rules.filter((r) => r.rule_type === "DENY").length, services: new Set(rules.map((r) => r.item_name_key ?? r.item_code)).size, sheets: report };
  if (mode !== "commit") return NextResponse.json({ ok: true, preview: true, ...summary });
  const { error } = await ctx.admin.rpc("bhyt_replace_rules", {
    p_organization_id: ctx.organizationId, p_actor: ctx.user.id, p_source: SOURCE_REF,
    p_rules: rules, p_pairs: ex.pairs,
  });
  if (error?.code === "23505") return NextResponse.json({ error: "Trùng quy tắc hoặc cặp dịch vụ với nguồn khác. Dữ liệu cũ được giữ nguyên." }, { status: 409 });
  if (error) return NextResponse.json({ error: "Không lưu được quy tắc. Kiểm tra dữ liệu và migration BHYT." }, { status: 503 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REVIEW_RULES_IMPORT", null, summary, "Nạp quy tắc ICD từ file hướng dẫn.");
  return NextResponse.json({ ok: true, ...summary });
}
