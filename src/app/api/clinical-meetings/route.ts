import { NextResponse } from "next/server";
import { MEETING_SELECT, MEETING_STATUSES, MEETING_TYPES, clean, cleanOrNull, isDate } from "@/lib/clinical-meetings";
import { meetingApiContext, meetingAudit } from "@/lib/clinical-meetings-server";

const PAGE_SIZE = 50;
const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

// Danh sách buổi sinh hoạt chuyên môn + số việc rút kinh nghiệm còn mở/quá hạn của từng buổi + tổng quan.
export async function GET(request: Request) {
  const ctx = await meetingApiContext("clinical_meeting.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const type = clean(sp.get("type"));
  const status = clean(sp.get("status"));
  const q = clean(sp.get("q"));
  let query = ctx.admin.from("clinical_meetings").select(MEETING_SELECT, { count: "exact" }).eq("organization_id", ctx.organizationId);
  if (type) query = query.eq("meeting_type", type);
  if (status) query = query.eq("status", status);
  if (q) {
    const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`;
    query = query.or(`title.ilike.${needle},case_ref.ilike.${needle},chair_name.ilike.${needle}`);
  }
  const { data, error, count } = await query.order("meeting_date", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (data ?? []).map((m: any) => m.id);
  const today = todayVn();
  const { data: acts } = ids.length ? await ctx.admin.from("clinical_meeting_actions").select("meeting_id,status,due_date").in("meeting_id", ids) : { data: [] as any[] };
  const stat = new Map<string, { total: number; open: number; overdue: number }>();
  for (const a of (acts ?? []) as any[]) {
    const s = stat.get(a.meeting_id) ?? { total: 0, open: 0, overdue: 0 };
    s.total += 1;
    if (a.status === "OPEN") { s.open += 1; if (a.due_date && a.due_date < today) s.overdue += 1; }
    stat.set(a.meeting_id, s);
  }
  const meetings = (data ?? []).map((m: any) => ({ ...m, total_actions: stat.get(m.id)?.total ?? 0, open_actions: stat.get(m.id)?.open ?? 0, overdue_actions: stat.get(m.id)?.overdue ?? 0 }));
  const head = (t: string) => ctx.admin.from(t).select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId);
  const [upcoming, held, openActions, overdueActions] = await Promise.all([
    head("clinical_meetings").eq("status", "PLANNED").gte("meeting_date", today),
    head("clinical_meetings").in("status", ["HELD", "CLOSED"]),
    head("clinical_meeting_actions").eq("status", "OPEN"),
    head("clinical_meeting_actions").eq("status", "OPEN").lt("due_date", today),
  ]);
  return NextResponse.json({ ok: true, meetings, total: count ?? 0, page, pageSize: PAGE_SIZE, summary: { upcoming: upcoming.count ?? 0, held: held.count ?? 0, open_actions: openActions.count ?? 0, overdue_actions: overdueActions.count ?? 0 } });
}

export async function POST(request: Request) {
  const ctx = await meetingApiContext("clinical_meeting.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const title = clean(body.title);
  if (!title) return NextResponse.json({ error: "Nhập nội dung/tên buổi sinh hoạt." }, { status: 400 });
  if (!(MEETING_TYPES as readonly string[]).includes(body.meeting_type)) return NextResponse.json({ error: "Loại buổi không hợp lệ." }, { status: 400 });
  if (!isDate(body.meeting_date)) return NextResponse.json({ error: "Chọn ngày họp." }, { status: 400 });
  const status = body.status === undefined ? "PLANNED" : body.status;
  if (status !== "PLANNED" && status !== "HELD") return NextResponse.json({ error: "Buổi mới chỉ có thể là Dự kiến hoặc Đã họp." }, { status: 400 });
  const departmentId = cleanOrNull(body.department_id);
  if (departmentId) {
    const { data: d } = await ctx.admin.from("departments").select("id").eq("id", departmentId).eq("organization_id", ctx.organizationId).maybeSingle();
    if (!d) return NextResponse.json({ error: "Khoa/phòng không hợp lệ." }, { status: 400 });
  }
  const attendees = body.attendee_count === null || body.attendee_count === undefined || body.attendee_count === "" ? null : Number(body.attendee_count);
  if (attendees !== null && (!Number.isInteger(attendees) || attendees < 0)) return NextResponse.json({ error: "Số người dự không hợp lệ." }, { status: 400 });
  const row = {
    organization_id: ctx.organizationId, meeting_type: body.meeting_type, title, meeting_date: body.meeting_date, status,
    location: cleanOrNull(body.location), department_id: departmentId, chair_name: cleanOrNull(body.chair_name), secretary_name: cleanOrNull(body.secretary_name),
    attendee_count: attendees, case_ref: cleanOrNull(body.case_ref), agenda: cleanOrNull(body.agenda), conclusion: cleanOrNull(body.conclusion),
    created_by: ctx.user.id, updated_by: ctx.user.id,
  };
  const { data, error } = await ctx.admin.from("clinical_meetings").insert(row).select(MEETING_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await meetingAudit(ctx.admin, ctx.user.id, "clinical_meetings", data.id, "CLINICAL_MEETING_CREATE", null, data, "Tạo buổi sinh hoạt chuyên môn.");
  return NextResponse.json({ ok: true, meeting: data });
}
