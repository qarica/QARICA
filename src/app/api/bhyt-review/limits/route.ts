import { NextResponse } from "next/server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { parseLimitLines } from "@/lib/bhyt-review-engine";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const MAX_LIMITS = 500;

export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  try {
    const data = await fetchAllRows<any>("giới hạn số lượng", (a, b) => ctx.admin.from("bhyt_review_limits").select("scope,match_type,match_value,max_quantity,note").eq("organization_id", ctx.organizationId).order("id").range(a, b));
    return NextResponse.json({ ok: true, limits: data });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được giới hạn số lượng." }, { status: 500 }); }
}

// Thay toàn bộ danh sách giới hạn số lượng theo ngày/ca/công suất bằng danh sách mới (dạng văn bản, mỗi dòng một giới hạn).
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  if (typeof body?.text !== "string") return NextResponse.json({ error: "Thiếu nội dung giới hạn." }, { status: 400 });
  const { limits, errors } = parseLimitLines(body.text);
  if (errors.length) return NextResponse.json({ error: errors.slice(0, 3).join(" ") }, { status: 400 });
  if (limits.length > MAX_LIMITS) return NextResponse.json({ error: `Tối đa ${MAX_LIMITS} giới hạn.` }, { status: 400 });
  const seen = new Set<string>();
  for (const l of limits) {
    const key = JSON.stringify([l.scope, l.match_type, l.match_value.toLowerCase()]);
    if (seen.has(key)) return NextResponse.json({ error: "Giới hạn bị trùng. Vui lòng kiểm tra lại." }, { status: 400 });
    seen.add(key);
  }
  const { error } = await ctx.admin.rpc("bhyt_replace_limits", {
    p_organization_id: ctx.organizationId, p_actor: ctx.user.id, p_items: limits,
  });
  if (error) return NextResponse.json({ error: "Không lưu được giới hạn. Vui lòng kiểm tra cấu hình và migration BHYT." }, { status: 503 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REVIEW_LIMITS_REPLACE", null, { count: limits.length }, "Cập nhật giới hạn số lượng theo ngày/ca.");
  return NextResponse.json({ ok: true, count: limits.length });
}
