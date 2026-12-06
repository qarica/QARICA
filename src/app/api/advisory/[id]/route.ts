import { NextResponse } from "next/server";
import { ADVISORY_SELECT, ADVISORY_STATUSES, ADVISORY_TOPICS, PRIORITIES, validateAdvisoryTransition, type AdvisoryStatus } from "@/lib/advisory";
import { clean, cleanOrNull, dateOrNull } from "@/lib/register-utils";
import { registerApiContext, registerAudit } from "@/lib/register-server";

// Sửa nội dung khi còn nháp; chuyển trạng thái (trình, ghi nhận phản hồi, ghi nhận đã thực hiện, rút) theo quy tắc chuyển bước.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await registerApiContext("advisory.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const { data: cur } = await ctx.admin.from("advisory_recommendations").select(ADVISORY_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!cur) return NextResponse.json({ error: "Không tìm thấy kiến nghị." }, { status: 404 });
  const patch: Record<string, unknown> = {};
  const contentFields = ["title", "content", "addressed_to", "topic", "priority", "recommendation_date", "response_due_date"];
  if (contentFields.some((f) => b[f] !== undefined)) {
    if (cur.status !== "DRAFT") return NextResponse.json({ error: "Chỉ sửa nội dung kiến nghị khi còn nháp." }, { status: 400 });
    if (b.title !== undefined) { if (!clean(b.title)) return NextResponse.json({ error: "Tiêu đề không được trống." }, { status: 400 }); patch.title = clean(b.title); }
    if (b.content !== undefined) { if (!clean(b.content)) return NextResponse.json({ error: "Nội dung không được trống." }, { status: 400 }); patch.content = clean(b.content); }
    if (b.addressed_to !== undefined) { if (!clean(b.addressed_to)) return NextResponse.json({ error: "Người nhận không được trống." }, { status: 400 }); patch.addressed_to = clean(b.addressed_to); }
    if (b.topic !== undefined) { if (!(ADVISORY_TOPICS as readonly string[]).includes(b.topic)) return NextResponse.json({ error: "Chủ đề không hợp lệ." }, { status: 400 }); patch.topic = b.topic; }
    if (b.priority !== undefined) { if (!(PRIORITIES as readonly string[]).includes(b.priority)) return NextResponse.json({ error: "Mức ưu tiên không hợp lệ." }, { status: 400 }); patch.priority = b.priority; }
    if (b.recommendation_date !== undefined) { const d = dateOrNull(b.recommendation_date); if (!d) return NextResponse.json({ error: "Ngày kiến nghị không hợp lệ." }, { status: 400 }); patch.recommendation_date = d; }
    if (b.response_due_date !== undefined) { const d = dateOrNull(b.response_due_date); if (d === undefined) return NextResponse.json({ error: "Hạn phản hồi không hợp lệ." }, { status: 400 }); patch.response_due_date = d; }
  }
  if (b.status !== undefined) {
    if (!(ADVISORY_STATUSES as readonly string[]).includes(b.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    const to = b.status as AdvisoryStatus;
    const note = cleanOrNull(b.note);
    const problem = validateAdvisoryTransition(cur.status as AdvisoryStatus, to, note);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    if (to !== cur.status) {
      patch.status = to;
      const now = new Date().toISOString();
      if (["ACCEPTED", "PARTIALLY_ACCEPTED", "DECLINED"].includes(to)) { patch.response_note = note; patch.responded_at = now; }
      if (to === "IMPLEMENTED") { patch.implementation_note = note; patch.implemented_at = now; }
    }
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { data, error } = await ctx.admin.from("advisory_recommendations").update({ ...patch, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", id).eq("organization_id", ctx.organizationId).select(ADVISORY_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await registerAudit(ctx.admin, ctx.user.id, "advisory_recommendations", id, patch.status ? "ADVISORY_STATUS" : "ADVISORY_UPDATE", cur, data, "Cập nhật kiến nghị tham mưu.");
  return NextResponse.json({ ok: true, item: data });
}
