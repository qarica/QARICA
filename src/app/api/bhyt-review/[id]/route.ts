import { NextResponse } from "next/server";
import { FINDING_SELECT, FINDING_STATUSES, RISK_LEVELS, clean, cleanOrNull, validateStatusChange, validateStatusForSource, statusSourceOf, type FindingStatus } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

// Cập nhật xử lý ca: giải trình, điều chỉnh, ghi nhận bị xuất toán, đóng; sửa mức nguy cơ/ghi chú. Ca đã đóng không đổi trạng thái.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { data: current } = await ctx.admin.from("bhyt_review_findings").select(FINDING_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!current) return NextResponse.json({ error: "Không tìm thấy ca." }, { status: 404 });
  const patch: Record<string, unknown> = {};
  if (body.resolution_note !== undefined) patch.resolution_note = cleanOrNull(body.resolution_note);
  if (body.risk_level !== undefined) { if (!(RISK_LEVELS as readonly string[]).includes(body.risk_level)) return NextResponse.json({ error: "Mức nguy cơ không hợp lệ." }, { status: 400 }); patch.risk_level = body.risk_level; }
  if (body.status !== undefined) {
    if (!(FINDING_STATUSES as readonly string[]).includes(body.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    const note = (patch.resolution_note !== undefined ? patch.resolution_note : current.resolution_note) as string | null;
    let kind: string | null = null;
    if ((current as any).batch_id) { const { data: bt } = await ctx.admin.from("bhyt_import_batches").select("kind").eq("id", (current as any).batch_id).eq("organization_id", ctx.organizationId).maybeSingle(); kind = (bt as any)?.kind ?? null; }
    const srcProblem = validateStatusForSource(statusSourceOf(kind), body.status as FindingStatus);
    if (srcProblem) return NextResponse.json({ error: srcProblem }, { status: 400 });
    const problem = validateStatusChange(current.status as FindingStatus, body.status, note);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    patch.status = body.status;
    if (body.status === "EXPLAINED" || body.status === "CORRECTED" || body.status === "REJECTED") patch.outcome_status = body.status; // đóng ca sau đó không làm mất kết cục
  }
  if (current.status === "CLOSED" && Object.keys(patch).length) return NextResponse.json({ error: "Ca đã đóng, không sửa." }, { status: 400 });
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { data, error } = await ctx.admin.from("bhyt_review_findings").update({ ...patch, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", id).eq("organization_id", ctx.organizationId).select(FINDING_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, id, patch.status ? "BHYT_REVIEW_STATUS" : "BHYT_REVIEW_UPDATE", current, data, "Cập nhật xử lý ca rủi ro BHYT.");
  return NextResponse.json({ ok: true, finding: data });
}
