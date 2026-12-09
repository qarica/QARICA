import { invalidateTechniqueAggregates } from "@/lib/technique-cache";
import { NextResponse } from "next/server";
import { clean, cleanOrNull, dateOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

// Chia kỹ thuật cho khoa theo chương (nhóm) của danh mục: xem số kỹ thuật mỗi chương (đọc) và chia hàng loạt (ghi).
export async function GET() {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.rpc("qlcl_technique_group_summary_v1", { p_organization_id: ctx.organizationId });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, groups: data ?? [] });
}

// Không có số quyết định => các mục chờ phê duyệt (PROPOSED). Có số quyết định => ghi thẳng APPROVED. Mục đã có (mọi trạng thái) giữ nguyên.
export async function POST(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const groupName = typeof body.group_name === "string" ? body.group_name : null;
  if (groupName === null) return NextResponse.json({ error: "Chọn chương cần chia." }, { status: 400 });
  const departmentIds = Array.from(new Set((Array.isArray(body.department_ids) ? body.department_ids : []).map(clean).filter(Boolean))) as string[];
  if (!departmentIds.length) return NextResponse.json({ error: "Chọn ít nhất một khoa/phòng." }, { status: 400 });
  if (departmentIds.length > 100) return NextResponse.json({ error: "Tối đa 100 khoa/phòng mỗi lần." }, { status: 400 });
  const dry = body.dry !== false;
  const approvalRef = cleanOrNull(body.approval_ref);
  const effective = dateOrNull(body.effective_date);
  const { data, error } = await ctx.admin.rpc("qlcl_technique_assign_group_v1", {
    p_organization_id: ctx.organizationId, p_user_id: ctx.user.id, p_group_name: groupName, p_department_ids: departmentIds,
    p_approval_ref: approvalRef, p_effective_date: effective, p_dry: dry,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!dry) {
    await techniqueAudit(ctx.admin, ctx.user.id, "technique_department_approvals", ctx.organizationId, "TECHNIQUE_APPROVAL_BULK_ASSIGN", null, { group_name: groupName, department_ids: departmentIds, approval_ref: approvalRef, result: data }, "Chia kỹ thuật cho khoa/phòng theo chương.");
    invalidateTechniqueAggregates(ctx.organizationId);
  }
  return NextResponse.json({ ok: true, dry, ...(data as object) });
}
