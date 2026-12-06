import { NextResponse } from "next/server";
import { ACTION_SELECT, MEETING_SELECT, MEETING_STATUSES, MEETING_TYPES, clean, cleanOrNull, isDate, validateTransition, type MeetingStatus } from "@/lib/clinical-meetings";
import { meetingApiContext, meetingAudit } from "@/lib/clinical-meetings-server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await meetingApiContext("clinical_meeting.view");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const { data: meeting, error } = await ctx.admin.from("clinical_meetings").select(MEETING_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!meeting) return NextResponse.json({ error: "Không tìm thấy buổi sinh hoạt." }, { status: 404 });
  const { data: actions } = await ctx.admin.from("clinical_meeting_actions").select(ACTION_SELECT).eq("meeting_id", id).eq("organization_id", ctx.organizationId).order("created_at");
  return NextResponse.json({ ok: true, meeting, actions: actions ?? [] });
}

// Sửa nội dung/biên bản và đổi trạng thái (Dự kiến → Đã họp → Đã đóng, hoặc Hủy). Buổi đã đóng bị khóa nội dung.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await meetingApiContext("clinical_meeting.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { data: current } = await ctx.admin.from("clinical_meetings").select(MEETING_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!current) return NextResponse.json({ error: "Không tìm thấy buổi sinh hoạt." }, { status: 404 });
  const patch: Record<string, unknown> = {};
  const contentKeys = ["title", "meeting_type", "meeting_date", "location", "department_id", "chair_name", "secretary_name", "attendee_count", "case_ref", "agenda", "conclusion"];
  const touchesContent = contentKeys.some((k) => body[k] !== undefined);
  if (current.status === "CLOSED" && touchesContent && body.status !== "HELD") return NextResponse.json({ error: "Buổi đã đóng, cần mở lại (Đã họp) trước khi sửa nội dung." }, { status: 400 });
  if (body.title !== undefined) { const t = clean(body.title); if (!t) return NextResponse.json({ error: "Nội dung buổi không được để trống." }, { status: 400 }); patch.title = t; }
  if (body.meeting_type !== undefined) { if (!(MEETING_TYPES as readonly string[]).includes(body.meeting_type)) return NextResponse.json({ error: "Loại buổi không hợp lệ." }, { status: 400 }); patch.meeting_type = body.meeting_type; }
  if (body.meeting_date !== undefined) { if (!isDate(body.meeting_date)) return NextResponse.json({ error: "Ngày họp không hợp lệ." }, { status: 400 }); patch.meeting_date = body.meeting_date; }
  for (const k of ["location", "chair_name", "secretary_name", "case_ref", "agenda", "conclusion"]) if (body[k] !== undefined) patch[k] = cleanOrNull(body[k]);
  if (body.attendee_count !== undefined) {
    const n = body.attendee_count === null || body.attendee_count === "" ? null : Number(body.attendee_count);
    if (n !== null && (!Number.isInteger(n) || n < 0)) return NextResponse.json({ error: "Số người dự không hợp lệ." }, { status: 400 });
    patch.attendee_count = n;
  }
  if (body.department_id !== undefined) {
    const d = cleanOrNull(body.department_id);
    if (d) { const { data: dep } = await ctx.admin.from("departments").select("id").eq("id", d).eq("organization_id", ctx.organizationId).maybeSingle(); if (!dep) return NextResponse.json({ error: "Khoa/phòng không hợp lệ." }, { status: 400 }); }
    patch.department_id = d;
  }
  if (body.status !== undefined) {
    if (!(MEETING_STATUSES as readonly string[]).includes(body.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    const conclusion = (patch.conclusion !== undefined ? patch.conclusion : current.conclusion) as string | null;
    const problem = validateTransition(current.status as MeetingStatus, body.status, conclusion);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    patch.status = body.status;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { data, error } = await ctx.admin.from("clinical_meetings").update({ ...patch, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", id).eq("organization_id", ctx.organizationId).select(MEETING_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await meetingAudit(ctx.admin, ctx.user.id, "clinical_meetings", id, patch.status ? "CLINICAL_MEETING_STATUS" : "CLINICAL_MEETING_UPDATE", current, data, "Cập nhật buổi sinh hoạt chuyên môn.");
  return NextResponse.json({ ok: true, meeting: data });
}
