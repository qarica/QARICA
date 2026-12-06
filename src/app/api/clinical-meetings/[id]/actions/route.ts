import { NextResponse } from "next/server";
import { ACTION_SELECT, clean, cleanOrNull, isDate } from "@/lib/clinical-meetings";
import { meetingApiContext, meetingAudit } from "@/lib/clinical-meetings-server";

// Thêm việc rút kinh nghiệm/kiến nghị sau buổi sinh hoạt.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await meetingApiContext("clinical_meeting.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const content = clean(body.content);
  if (!content) return NextResponse.json({ error: "Nhập nội dung việc cần làm." }, { status: 400 });
  const due = cleanOrNull(body.due_date);
  if (due && !isDate(due)) return NextResponse.json({ error: "Hạn không hợp lệ." }, { status: 400 });
  const { data: meeting } = await ctx.admin.from("clinical_meetings").select("id,status").eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!meeting) return NextResponse.json({ error: "Không tìm thấy buổi sinh hoạt." }, { status: 404 });
  if (meeting.status === "CLOSED" || meeting.status === "CANCELLED") return NextResponse.json({ error: "Buổi đã đóng hoặc hủy, không thêm việc mới." }, { status: 400 });
  const deptId = cleanOrNull(body.owner_department_id);
  if (deptId) { const { data: d } = await ctx.admin.from("departments").select("id").eq("id", deptId).eq("organization_id", ctx.organizationId).maybeSingle(); if (!d) return NextResponse.json({ error: "Khoa/phòng không hợp lệ." }, { status: 400 }); }
  const { data, error } = await ctx.admin.from("clinical_meeting_actions").insert({ organization_id: ctx.organizationId, meeting_id: id, content, owner_department_id: deptId, owner_name: cleanOrNull(body.owner_name), due_date: due, created_by: ctx.user.id }).select(ACTION_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await meetingAudit(ctx.admin, ctx.user.id, "clinical_meeting_actions", data.id, "CLINICAL_MEETING_ACTION_CREATE", null, data, "Thêm việc rút kinh nghiệm.");
  return NextResponse.json({ ok: true, action: data });
}
