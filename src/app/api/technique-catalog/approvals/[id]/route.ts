import { NextResponse } from "next/server";
import { TECHNIQUE_APPROVAL_SELECT, clean, cleanOrNull, dateOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

// Quyết định phê duyệt: approve (bắt buộc số quyết định), reject (từ chối đề xuất), suspend (tạm dừng), revoke (thu hồi), reopen (đề xuất lại).
const NEXT: Record<string, { from: string[]; to: string }> = {
  approve: { from: ["PROPOSED", "SUSPENDED"], to: "APPROVED" },
  reject: { from: ["PROPOSED"], to: "REVOKED" },
  suspend: { from: ["APPROVED"], to: "SUSPENDED" },
  revoke: { from: ["APPROVED", "SUSPENDED"], to: "REVOKED" },
  reopen: { from: ["REVOKED"], to: "PROPOSED" },
};

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const action = clean(body.action);
  const rule = NEXT[action];
  if (!rule) return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 400 });

  const { data: before } = await ctx.admin.from("technique_department_approvals").select(TECHNIQUE_APPROVAL_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!before) return NextResponse.json({ error: "Không tìm thấy mục phê duyệt." }, { status: 404 });
  if (!rule.from.includes(before.status)) return NextResponse.json({ error: "Trạng thái hiện tại không cho phép thao tác này." }, { status: 409 });

  const approvalRef = cleanOrNull(body.approval_ref);
  if (action === "approve" && !approvalRef) return NextResponse.json({ error: "Phê duyệt cần nhập số quyết định/văn bản phê duyệt." }, { status: 400 });

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { status: rule.to, updated_at: now, note: cleanOrNull(body.note) ?? before.note };
  if (action === "approve") {
    patch.approval_ref = approvalRef;
    patch.effective_date = dateOrNull(body.effective_date);
    patch.decided_by = ctx.user.id;
    patch.decided_at = now;
  } else if (action === "reopen") {
    patch.proposed_by = ctx.user.id;
    patch.proposed_at = now;
    patch.decided_by = null;
    patch.decided_at = null;
    patch.approval_ref = null;
    patch.effective_date = null;
  } else {
    patch.decided_by = ctx.user.id;
    patch.decided_at = now;
  }
  const { data, error } = await ctx.admin.from("technique_department_approvals").update(patch).eq("id", id).eq("organization_id", ctx.organizationId).select(TECHNIQUE_APPROVAL_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_department_approvals", id, `TECHNIQUE_APPROVAL_${action.toUpperCase()}`, before, data, "Quyết định phê duyệt kỹ thuật theo khoa/phòng.");
  return NextResponse.json({ ok: true, approval: data });
}
