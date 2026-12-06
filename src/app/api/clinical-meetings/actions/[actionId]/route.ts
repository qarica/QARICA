import { NextResponse } from "next/server";
import { ACTION_SELECT, ACTION_STATUSES, clean, cleanOrNull, isDate } from "@/lib/clinical-meetings";
import { meetingApiContext, meetingAudit } from "@/lib/clinical-meetings-server";

// Đánh dấu hoàn thành/mở lại hoặc sửa việc rút kinh nghiệm.
export async function PATCH(request: Request, { params }: { params: Promise<{ actionId: string }> }) {
  const ctx = await meetingApiContext("clinical_meeting.manage");
  if (!ctx.ok) return ctx.response;
  const { actionId } = await params;
  const body = await request.json().catch(() => ({}));
  const { data: current } = await ctx.admin.from("clinical_meeting_actions").select(ACTION_SELECT).eq("id", actionId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!current) return NextResponse.json({ error: "Không tìm thấy việc." }, { status: 404 });
  const patch: Record<string, unknown> = {};
  if (body.content !== undefined) { const c = clean(body.content); if (!c) return NextResponse.json({ error: "Nội dung không được để trống." }, { status: 400 }); patch.content = c; }
  if (body.owner_name !== undefined) patch.owner_name = cleanOrNull(body.owner_name);
  if (body.due_date !== undefined) { const d = cleanOrNull(body.due_date); if (d && !isDate(d)) return NextResponse.json({ error: "Hạn không hợp lệ." }, { status: 400 }); patch.due_date = d; }
  if (body.status !== undefined) {
    if (!(ACTION_STATUSES as readonly string[]).includes(body.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    patch.status = body.status; patch.done_at = body.status === "DONE" ? new Date().toISOString() : null;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { data, error } = await ctx.admin.from("clinical_meeting_actions").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", actionId).eq("organization_id", ctx.organizationId).select(ACTION_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await meetingAudit(ctx.admin, ctx.user.id, "clinical_meeting_actions", actionId, "CLINICAL_MEETING_ACTION_UPDATE", current, data, "Cập nhật việc rút kinh nghiệm.");
  return NextResponse.json({ ok: true, action: data });
}
