import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

const PAGE_SIZE = 50;
const KINDS = ["portal_not_byt", "claimable_not_portal"] as const;

// Danh sách ngoại lệ theo nguyên tắc BYT duyệt → tạo giá HIS → áp cổng BHYT:
// portal_not_byt: đã áp cổng BHYT nhưng BYT chưa duyệt; claimable_not_portal: BYT đã duyệt, có mã dùng chung nhưng chưa áp cổng.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const kind = clean(sp.get("kind")) ?? "";
  if (!(KINDS as readonly string[]).includes(kind)) return NextResponse.json({ error: "Loại danh sách không hợp lệ." }, { status: 400 });
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const { data, error, count } = await ctx.admin
    .rpc("qlcl_technique_exceptions_v1", { p_organization_id: ctx.organizationId, p_kind: kind }, { count: "exact" })
    .order("code", { ascending: true })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, rows: data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE });
}
