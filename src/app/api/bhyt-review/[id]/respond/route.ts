import { NextResponse } from "next/server";
import { FINDING_SELECT, clean } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const ALLOWED = ["EXPLAINED", "CORRECTED"] as const;

// Khoa tự trả lời ca ĐÃ GỬI về khoa mình: giải trình hoặc báo đã điều chỉnh (bắt buộc ghi chú).
// Không đóng ca, không ghi nhận xuất toán (việc của phòng QLCL/BHYT). Ca của khoa khác hoặc chưa gửi → 404 như không tồn tại.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await bhytApiContext("bhyt_review.respond");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const status = String(body.status ?? "");
  const note = clean(body.note).slice(0, 1000);
  if (!(ALLOWED as readonly string[]).includes(status)) return NextResponse.json({ error: "Chỉ được chọn “Đã giải trình” hoặc “Đã điều chỉnh”." }, { status: 400 });
  if (!note) return NextResponse.json({ error: "Cần ghi nội dung giải trình/điều chỉnh." }, { status: 400 });
  const { data: current } = await ctx.admin.from("bhyt_review_findings").select(FINDING_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  const visible = current && (ctx.scope.all || (!!current.department_id && ctx.scope.departmentIds.includes(current.department_id) && !!current.sent_at));
  if (!current || !visible) return NextResponse.json({ error: "Không tìm thấy ca." }, { status: 404 });
  if (current.status !== "OPEN" && current.status !== "EXPLAINED") return NextResponse.json({ error: "Ca này đã được xử lý hoặc đóng, khoa không thể trả lời lại." }, { status: 400 });
  const now = new Date().toISOString();
  const { data, error } = await ctx.admin.from("bhyt_review_findings")
    .update({ status, resolution_note: note, outcome_status: status, responded_by: ctx.user.id, responded_at: now, updated_by: ctx.user.id, updated_at: now })
    .eq("id", id).eq("organization_id", ctx.organizationId).in("status", ["OPEN", "EXPLAINED"]).select(FINDING_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, id, "BHYT_REVIEW_RESPOND", current, data, "Khoa trả lời ca rủi ro BHYT.");
  return NextResponse.json({ ok: true, finding: data });
}
