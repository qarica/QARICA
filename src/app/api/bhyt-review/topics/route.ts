import { NextResponse } from "next/server";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { TOPIC_FILE_MAX_COLS, TOPIC_FILE_MAX_ROWS, topicFileKey } from "@/lib/bhyt-topic-file";

// Thư viện chuyên đề theo file (18/12/2026): đọc đúng sheet, thứ tự dòng và mọi cột như file; nạp file mới thay toàn bộ thư viện.
const COLS = "topic_key,sheet_name,sort_order,code,group_name,name,file_columns";
const str = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  try {
    const topics = await fetchAllRows<any>("thư viện chuyên đề", (a, b) => ctx.admin.from("bhyt_review_topics").select(COLS).eq("organization_id", ctx.organizationId).eq("is_active", true).order("sort_order", { nullsFirst: false }).order("id").range(a, b));
    return NextResponse.json({ ok: true, topics });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được thư viện chuyên đề." }, { status: 500 });
  }
}

// Nạp file chuyên đề (bhyt_review.manage): thêm bản mới trước, thành công mới xóa bản cũ, nên lỗi giữa chừng không làm mất thư viện.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => null);
  const input = Array.isArray(body?.rows) ? (body.rows as any[]) : [];
  if (!input.length) return NextResponse.json({ error: "File không có chuyên đề nào (cần sheet có cột “Tên chuyên đề”)." }, { status: 400 });
  if (input.length > TOPIC_FILE_MAX_ROWS) return NextResponse.json({ error: `Mỗi file tối đa ${TOPIC_FILE_MAX_ROWS} chuyên đề.` }, { status: 400 });
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 17);
  const rows: Record<string, unknown>[] = [];
  for (const [i, t] of input.entries()) {
    const name = str(t?.name, 500);
    if (!name) return NextResponse.json({ error: `Dòng ${i + 1} thiếu tên chuyên đề.` }, { status: 400 });
    const cols = Array.isArray(t?.file_columns) ? (t.file_columns as any[]).slice(0, TOPIC_FILE_MAX_COLS).map((c) => ({ h: String(c?.h ?? "").slice(0, 300), v: String(c?.v ?? "").slice(0, 4000) })) : [];
    const r: Record<string, unknown> = {
      organization_id: ctx.organizationId, topic_key: topicFileKey(stamp, i + 1), sheet_name: str(t?.sheet_name, 120), sort_order: i + 1,
      code: str(t?.code, 40), group_name: str(t?.group_name, 80), name, legal_basis: str(t?.legal_basis, 4000), payment_basis: str(t?.payment_basis, 4000),
      audit_rule: str(t?.audit_rule, 4000), source_ref: str(t?.source_ref, 200), file_columns: cols, cost_codes: [], is_active: true, created_by: ctx.user.id,
    };
    rows.push(r);
  }
  const { data: old, error: e0 } = await ctx.admin.from("bhyt_review_topics").select("id").eq("organization_id", ctx.organizationId);
  if (e0) return NextResponse.json({ error: e0.message }, { status: 400 });
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await ctx.admin.from("bhyt_review_topics").insert(rows.slice(i, i + 500));
    if (error) { await ctx.admin.from("bhyt_review_topics").delete().eq("organization_id", ctx.organizationId).like("topic_key", `file|${stamp}|%`); return NextResponse.json({ error: error.message }, { status: 400 }); }
  }
  const oldIds = (old ?? []).map((o: { id: string }) => o.id);
  for (let i = 0; i < oldIds.length; i += 200) {
    const { error } = await ctx.admin.from("bhyt_review_topics").delete().eq("organization_id", ctx.organizationId).in("id", oldIds.slice(i, i + 200));
    if (error) return NextResponse.json({ error: `Đã nạp ${rows.length} chuyên đề mới nhưng chưa xóa hết bản cũ: ${error.message}` }, { status: 500 });
  }
  const sheets = [...new Set(rows.map((r) => r.sheet_name as string | null))];
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_TOPICS_REPLACE", { count: oldIds.length }, { count: rows.length, sheets, file: str(body?.file_name, 200) }, "Nạp file chuyên đề: thay toàn bộ thư viện.");
  return NextResponse.json({ ok: true, added: rows.length, removed: oldIds.length });
}
