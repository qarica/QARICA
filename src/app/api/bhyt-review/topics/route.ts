import { NextResponse } from "next/server";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { mergeTopic, TOPIC_ERROR_TYPES, type TopicDraft } from "@/lib/bhyt-topics";

const MAX_BATCH = 300;
const LIST_LIMIT = 200; // một trang; phân trang bằng offset (PostgREST cắt im lặng ở 1000 dòng)
const COLS = "topic_key,code,group_name,name,error_type,cost_codes,legal_basis,payment_basis,audit_rule,deduction_code,deduction_reason,min_interval_days,source_ref";
const clip = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

// Đọc thư viện chuyên đề (bhyt_review.view).
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const url = new URL(request.url);
  const group = url.searchParams.get("group")?.trim();
  const q = url.searchParams.get("q")?.trim().replace(/[%_\\,()]/g, " ").trim();
  const pageSize = Math.min(1000, Math.max(1, Math.floor(Number(url.searchParams.get("limit"))) || LIST_LIMIT));
  const offset = Math.max(0, Math.floor(Number(url.searchParams.get("offset"))) || 0);
  let query = ctx.admin.from("bhyt_review_topics").select(COLS, { count: "exact" }).eq("organization_id", ctx.organizationId).eq("is_active", true);
  if (group) query = query.eq("group_name", group);
  if (q) { const needle = `%${q}%`; query = query.or(`name.ilike.${needle},code.ilike.${needle},audit_rule.ilike.${needle},legal_basis.ilike.${needle}`); }
  const { data, error, count } = await query.order("group_name").order("code", { nullsFirst: false }).order("name").order("id").range(offset, offset + pageSize - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  // Danh sách nhóm: phân trang đầy đủ (PostgREST cắt im lặng ở 1000 dòng) — lỗi thì báo lỗi, không trả danh sách nhóm thiếu.
  let groups: { group_name: string | null }[];
  try { groups = await fetchAllRows<{ group_name: string | null }>("danh sách nhóm chuyên đề", (a, b) => ctx.admin.from("bhyt_review_topics").select("group_name").eq("organization_id", ctx.organizationId).eq("is_active", true).order("id").range(a, b)); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được danh sách nhóm chuyên đề." }, { status: 500 }); }
  const total = count ?? 0;
  return NextResponse.json({ ok: true, topics: data ?? [], total, offset, next_offset: offset + (data?.length ?? 0), truncated: offset + (data?.length ?? 0) < total, groups: [...new Set(groups.map((g) => g.group_name).filter(Boolean) as string[])].sort() });
}

// Nạp/cập nhật chuyên đề theo từng lô (bhyt_review.manage): trùng khóa thì gộp (giá trị mới không rỗng thắng), không xóa chuyên đề đã có.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.topics) || !body.topics.length) return NextResponse.json({ error: "Không có chuyên đề nào để nạp." }, { status: 400 });
  if (body.topics.length > MAX_BATCH) return NextResponse.json({ error: `Mỗi lần tối đa ${MAX_BATCH} chuyên đề.` }, { status: 400 });
  const drafts: TopicDraft[] = [];
  for (const t of body.topics as any[]) {
    const name = clip(t?.name, 500); const key = clip(t?.topic_key, 190);
    if (!name || !key) continue;
    const et = typeof t.error_type === "string" && (TOPIC_ERROR_TYPES as readonly string[]).includes(t.error_type) ? (t.error_type as TopicDraft["error_type"]) : null;
    const days = Number(t.min_interval_days);
    drafts.push({
      topic_key: key, code: clip(t.code, 40), group_name: clip(t.group_name, 80), name, error_type: et,
      cost_codes: Array.isArray(t.cost_codes) ? [...new Set((t.cost_codes as unknown[]).filter((c): c is string => typeof c === "string" && c.length <= 40))].slice(0, 400) : [],
      legal_basis: clip(t.legal_basis, 4000), payment_basis: clip(t.payment_basis, 4000), audit_rule: clip(t.audit_rule, 4000), deduction_code: clip(t.deduction_code, 40), deduction_reason: clip(t.deduction_reason, 1000),
      min_interval_days: Number.isInteger(days) && days >= 1 && days <= 3650 ? days : null, source_ref: clip(body.source_ref ?? t.source_ref, 200),
    });
  }
  if (!drafts.length) return NextResponse.json({ error: "Chuyên đề thiếu tên." }, { status: 400 });
  const keys = drafts.map((d) => d.topic_key);
  const { data: existing, error: e1 } = await ctx.admin.from("bhyt_review_topics").select(COLS).eq("organization_id", ctx.organizationId).in("topic_key", keys);
  if (e1) return NextResponse.json({ error: e1.message }, { status: 400 });
  const have = new Map(((existing ?? []) as TopicDraft[]).map((e) => [e.topic_key, e]));
  const rows = drafts.map((d) => ({ organization_id: ctx.organizationId, ...(have.has(d.topic_key) ? mergeTopic(have.get(d.topic_key)!, d) : d), is_active: true, created_by: ctx.user.id, updated_at: new Date().toISOString() }));
  const { error } = await ctx.admin.from("bhyt_review_topics").upsert(rows, { onConflict: "organization_id,topic_key" });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const added = drafts.filter((d) => !have.has(d.topic_key)).length;
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_TOPICS_IMPORT", null, { added, updated: drafts.length - added }, "Nạp thư viện chuyên đề giám định BHYT.");
  return NextResponse.json({ ok: true, added, updated: drafts.length - added });
}
