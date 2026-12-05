import { NextResponse } from "next/server";
import { TECHNIQUE_PRIVILEGE_SELECT, cleanOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

// Thu hồi quyền thực hiện kỹ thuật của một bác sĩ (giữ lại dòng để có lịch sử, không xóa).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { data: before } = await ctx.admin.from("technique_practitioner_privileges").select(TECHNIQUE_PRIVILEGE_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!before) return NextResponse.json({ error: "Không tìm thấy quyền đã phân." }, { status: 404 });
  if (before.status === "REVOKED") return NextResponse.json({ ok: true, privilege: before, existing: true });
  const { data, error } = await ctx.admin
    .from("technique_practitioner_privileges")
    .update({ status: "REVOKED", revoked_by: ctx.user.id, revoked_at: new Date().toISOString(), note: cleanOrNull(body.note) ?? before.note })
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .select(TECHNIQUE_PRIVILEGE_SELECT)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_practitioner_privileges", id, "TECHNIQUE_PRIVILEGE_REVOKE", before, data, "Thu hồi quyền thực hiện kỹ thuật.");
  return NextResponse.json({ ok: true, privilege: data });
}
