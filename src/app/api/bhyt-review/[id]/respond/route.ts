import { NextResponse } from "next/server";
import { FINDING_SELECT, clean, statusSourceOf, validateStatusForSource, type FindingStatus } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const ALLOWED = ["EXPLAINED", "CORRECTED"] as const;

// Khoa tự trả lời ca ĐÃ GỬI về khoa mình: giải trình hoặc báo đã điều chỉnh (bắt buộc ghi chú).
// Không đóng ca, không ghi nhận xuất toán (việc của phòng QLCL/BHYT). Ca của khoa khác hoặc chưa gửi → 404 như không tồn tại.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await bhytApiContext("bhyt_review.respond");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Nội dung không hợp lệ." }, { status: 400 });
  const status = String(body.status ?? "");
  const note = clean(body.note);
  if (note.length > 1000) return NextResponse.json({ error: "Nội dung tối đa 1.000 ký tự." }, { status: 400 });
  if (!(ALLOWED as readonly string[]).includes(status)) return NextResponse.json({ error: "Chỉ được chọn “Đã giải trình” hoặc “Đã điều chỉnh”." }, { status: 400 });
  if (!note) return NextResponse.json({ error: "Cần ghi nội dung giải trình/điều chỉnh." }, { status: 400 });
  const { data: current, error: readError } = await ctx.admin.from("bhyt_review_findings").select(FINDING_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (readError) return NextResponse.json({ error: "Không tải được ca." }, { status: 503 });
  const visible = current && !!current.sent_at && !!current.department_id &&
    (ctx.scope.all || ctx.scope.departmentIds.includes(current.department_id));
  if (!current || !visible) return NextResponse.json({ error: "Không tìm thấy ca." }, { status: 404 });
  if (current.status !== "OPEN" && current.status !== "EXPLAINED") return NextResponse.json({ error: "Ca này đã được xử lý hoặc đóng, khoa không thể trả lời lại." }, { status: 400 });
  if (current.batch_id) {
    const { data: batch, error: batchError } = await ctx.admin.from("bhyt_import_batches").select("kind")
      .eq("id", current.batch_id).eq("organization_id", ctx.organizationId).maybeSingle();
    if (batchError || !batch?.kind) return NextResponse.json({ error: "Chưa xác minh được nguồn ca." }, { status: 503 });
    const problem = validateStatusForSource(statusSourceOf(batch.kind), status as FindingStatus);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }
  const now = new Date().toISOString();
  if (body.updated_at !== undefined && body.updated_at !== current.updated_at) return NextResponse.json({ error: "Ca đã thay đổi. Tải lại danh sách và kiểm tra trước khi lưu." }, { status: 409 });
  const { data, error } = await ctx.admin.from("bhyt_review_findings")
    .update({ status, resolution_note: note, outcome_status: status, responded_by: ctx.user.id, responded_at: now, updated_by: ctx.user.id, updated_at: now })
    .eq("id", id).eq("organization_id", ctx.organizationId)
    .eq("department_id", current.department_id).eq("sent_at", current.sent_at)
    .eq("status", current.status).eq("updated_at", current.updated_at).select(FINDING_SELECT).maybeSingle();
  if (error) return NextResponse.json({ error: "Không lưu được ca." }, { status: 503 });
  if (!data) return NextResponse.json({ error: "Ca đã thay đổi. Tải lại danh sách và kiểm tra trước khi lưu." }, { status: 409 });
  await bhytAudit(ctx.admin, ctx.user.id, id, "BHYT_REVIEW_RESPOND", current, data, "Khoa trả lời ca rủi ro BHYT.");
  return NextResponse.json({ ok: true, finding: ctx.scope.all ? data : { ...data, source_file: null } });
}
