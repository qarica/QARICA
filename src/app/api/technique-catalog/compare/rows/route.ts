import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

const PAGE_SIZE = 50;
const ISSUES = ["not_byt", "not_portal", "missing_price", "fee_below_bhyt", "pl1_unmapped", "unmatched"] as const;
const like = (value: string) => `%${value.replace(/[%_\\,()]/g, " ").trim()}%`;

// Danh sách kỹ thuật HIS kèm cờ đối chiếu; lọc theo vấn đề cần xử lý (issue) và từ khóa, phân trang ở máy chủ.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const issue = clean(sp.get("issue"));
  const q = clean(sp.get("q"));
  let query = ctx.admin.rpc("qlcl_technique_his_rows_v1", { p_organization_id: ctx.organizationId }, { count: "exact" });
  if (issue === "not_byt") query = query.eq("in_byt", false);
  else if (issue === "not_portal") query = query.eq("in_portal", false);
  else if (issue === "missing_price") query = query.eq("missing_price", true);
  else if (issue === "fee_below_bhyt") query = query.eq("fee_below_bhyt", true);
  else if (issue === "pl1_unmapped") query = query.eq("matched_appendix", 1).is("tt23_codes", null);
  else if (issue === "unmatched") query = query.is("matched_appendix", null);
  else if (issue && !(ISSUES as readonly string[]).includes(issue)) return NextResponse.json({ error: "Bộ lọc không hợp lệ." }, { status: 400 });
  if (q) query = query.or(`code.ilike.${like(q)},name.ilike.${like(q)},ref_code.ilike.${like(q)}`);
  const { data, error, count } = await query.order("code", { ascending: true }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, rows: data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE });
}
