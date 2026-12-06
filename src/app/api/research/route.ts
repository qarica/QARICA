import { NextResponse } from "next/server";
import { RESEARCH_LEVELS, RESEARCH_SELECT } from "@/lib/research";
import { clean, cleanOrNull, dateOrNull } from "@/lib/register-utils";
import { registerApiContext, registerAudit } from "@/lib/register-server";

const PAGE_SIZE = 50;

export async function GET(request: Request) {
  const ctx = await registerApiContext("research.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  let query = ctx.admin.from("research_projects").select(RESEARCH_SELECT, { count: "exact" }).eq("organization_id", ctx.organizationId);
  for (const [param, col] of [["status", "status"], ["level", "level"], ["department_id", "department_id"]] as const) { const v = clean(sp.get(param)); if (v) query = query.eq(col, v); }
  const q = clean(sp.get("q"));
  if (q) { const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`; query = query.or(`title.ilike.${needle},lead_name.ilike.${needle}`); }
  const { data, error, count } = await query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const base = () => ctx.admin.from("research_projects").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId);
  const [ongoing, ethics, completed, published] = await Promise.all([base().eq("status", "ONGOING"), base().eq("status", "ETHICS_REVIEW"), base().eq("status", "COMPLETED"), base().eq("status", "PUBLISHED")]);
  return NextResponse.json({ ok: true, items: data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE, summary: { ongoing: ongoing.count ?? 0, ethics_review: ethics.count ?? 0, completed: completed.count ?? 0, published: published.count ?? 0 } });
}

export async function POST(request: Request) {
  const ctx = await registerApiContext("research.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const title = clean(b.title), lead = clean(b.lead_name);
  if (!title) return NextResponse.json({ error: "Nhập tên đề tài." }, { status: 400 });
  if (!lead) return NextResponse.json({ error: "Nhập chủ nhiệm đề tài." }, { status: 400 });
  const level = b.level ?? "CO_SO";
  if (!(RESEARCH_LEVELS as readonly string[]).includes(level)) return NextResponse.json({ error: "Cấp đề tài không hợp lệ." }, { status: 400 });
  const start = dateOrNull(b.start_date), end = dateOrNull(b.end_date);
  if (start === undefined || end === undefined) return NextResponse.json({ error: "Ngày không hợp lệ." }, { status: 400 });
  if (start && end && end < start) return NextResponse.json({ error: "Ngày kết thúc phải sau ngày bắt đầu." }, { status: 400 });
  const departmentId = cleanOrNull(b.department_id);
  if (departmentId) { const { data: d } = await ctx.admin.from("departments").select("id").eq("id", departmentId).eq("organization_id", ctx.organizationId).maybeSingle(); if (!d) return NextResponse.json({ error: "Khoa/phòng không hợp lệ." }, { status: 400 }); }
  const { data, error } = await ctx.admin.from("research_projects").insert({ organization_id: ctx.organizationId, title, level, lead_name: lead, department_id: departmentId, members: cleanOrNull(b.members), involves_human_subjects: b.involves_human_subjects !== false, start_date: start, end_date: end, funding_source: cleanOrNull(b.funding_source), notes: cleanOrNull(b.notes), created_by: ctx.user.id, updated_by: ctx.user.id }).select(RESEARCH_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await registerAudit(ctx.admin, ctx.user.id, "research_projects", data.id, "RESEARCH_CREATE", null, data, "Đăng ký đề tài nghiên cứu.");
  return NextResponse.json({ ok: true, item: data });
}
