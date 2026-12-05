import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

const PAGE_SIZE = 50;
const ISSUES = ["done", "not_his", "his_not_portal", "portal_not_his", "missing_price", "fee_below_bhyt"] as const;
const like = (value: string) => `%${value.replace(/[%_\\,()]/g, " ").trim()}%`;

// Phạm vi quản trị lâm sàng = kỹ thuật BYT đã phê duyệt: mỗi dòng là một kỹ thuật được duyệt kèm trạng thái đã có trên HIS, đã áp cổng BHYT
// và giá trên HIS. Lọc theo vấn đề cần xử lý (issue) và từ khóa, phân trang ở máy chủ. Dịch vụ HIS ngoài danh sách này không hiển thị.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const issue = clean(sp.get("issue"));
  const q = clean(sp.get("q"));
  if (issue && !(ISSUES as readonly string[]).includes(issue)) return NextResponse.json({ error: "Bộ lọc không hợp lệ." }, { status: 400 });
  let query = ctx.admin.rpc("qlcl_technique_scope_rows_v1", { p_organization_id: ctx.organizationId }, { count: "exact" });
  if (issue === "done") query = query.eq("on_his", true).eq("on_portal", true);
  else if (issue === "not_his") query = query.eq("on_his", false);
  else if (issue === "his_not_portal") query = query.eq("on_his", true).eq("on_portal", false);
  else if (issue === "portal_not_his") query = query.eq("on_portal", true).eq("on_his", false);
  else if (issue === "missing_price") query = query.eq("missing_price", true);
  else if (issue === "fee_below_bhyt") query = query.eq("fee_below_bhyt", true);
  if (q) query = query.or(`code.ilike.${like(q)},name.ilike.${like(q)},his_code.ilike.${like(q)},his_name.ilike.${like(q)}`);
  const { data, error, count } = await query.order("code", { ascending: true }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, rows: data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE });
}
