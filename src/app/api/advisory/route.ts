import { NextResponse } from "next/server";
import { ADVISORY_SELECT, ADVISORY_TOPICS, PRIORITIES } from "@/lib/advisory";
import { clean, dateOrNull, isDate } from "@/lib/register-utils";
import { registerApiContext, registerAudit } from "@/lib/register-server";

const PAGE_SIZE = 50;
const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

export async function GET(request: Request) {
  const ctx = await registerApiContext("advisory.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  let query = ctx.admin.from("advisory_recommendations").select(ADVISORY_SELECT, { count: "exact" }).eq("organization_id", ctx.organizationId);
  for (const [param, col] of [["status", "status"], ["topic", "topic"], ["priority", "priority"]] as const) { const v = clean(sp.get(param)); if (v) query = query.eq(col, v); }
  const q = clean(sp.get("q"));
  if (q) { const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`; query = query.or(`title.ilike.${needle},content.ilike.${needle},addressed_to.ilike.${needle}`); }
  const { data, error, count } = await query.order("recommendation_date", { ascending: false }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const base = () => ctx.admin.from("advisory_recommendations").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId);
  const [sent, overdue, accepted, implemented] = await Promise.all([
    base().eq("status", "SENT"),
    base().eq("status", "SENT").lt("response_due_date", todayVn()),
    base().in("status", ["ACCEPTED", "PARTIALLY_ACCEPTED"]),
    base().eq("status", "IMPLEMENTED"),
  ]);
  return NextResponse.json({ ok: true, items: data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE, summary: { awaiting: sent.count ?? 0, overdue: overdue.count ?? 0, to_implement: accepted.count ?? 0, implemented: implemented.count ?? 0 } });
}

export async function POST(request: Request) {
  const ctx = await registerApiContext("advisory.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const title = clean(b.title), content = clean(b.content), to = clean(b.addressed_to);
  if (!title) return NextResponse.json({ error: "Nhập tiêu đề kiến nghị." }, { status: 400 });
  if (!content) return NextResponse.json({ error: "Nhập nội dung kiến nghị." }, { status: 400 });
  if (!to) return NextResponse.json({ error: "Nhập người/đơn vị nhận kiến nghị." }, { status: 400 });
  if (!isDate(b.recommendation_date)) return NextResponse.json({ error: "Chọn ngày kiến nghị." }, { status: 400 });
  const topic = b.topic ?? "KHAC", priority = b.priority ?? "MEDIUM";
  if (!(ADVISORY_TOPICS as readonly string[]).includes(topic)) return NextResponse.json({ error: "Chủ đề không hợp lệ." }, { status: 400 });
  if (!(PRIORITIES as readonly string[]).includes(priority)) return NextResponse.json({ error: "Mức ưu tiên không hợp lệ." }, { status: 400 });
  const due = dateOrNull(b.response_due_date);
  if (due === undefined) return NextResponse.json({ error: "Hạn phản hồi không hợp lệ." }, { status: 400 });
  const { data, error } = await ctx.admin.from("advisory_recommendations").insert({ organization_id: ctx.organizationId, recommendation_date: b.recommendation_date, title, content, topic, priority, addressed_to: to, response_due_date: due, created_by: ctx.user.id, updated_by: ctx.user.id }).select(ADVISORY_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await registerAudit(ctx.admin, ctx.user.id, "advisory_recommendations", data.id, "ADVISORY_CREATE", null, data, "Tạo kiến nghị tham mưu.");
  return NextResponse.json({ ok: true, item: data });
}
