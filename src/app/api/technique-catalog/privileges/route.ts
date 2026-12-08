import { NextResponse } from "next/server";
import { TECHNIQUE_PRIVILEGE_SELECT, clean, cleanOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

// Quyền kỹ thuật của một bác sĩ, kèm trạng thái phê duyệt HIỆN TẠI của khoa (quyền chỉ có hiệu lực khi khoa còn được duyệt kỹ thuật đó).
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const credentialId = clean(new URL(request.url).searchParams.get("credential_id"));
  if (!credentialId) return NextResponse.json({ error: "Thiếu hồ sơ bác sĩ." }, { status: 400 });
  const { data: credential } = await ctx.admin.from("practitioner_credentials").select("id,department_id").eq("id", credentialId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!credential) return NextResponse.json({ error: "Không tìm thấy hồ sơ bác sĩ." }, { status: 404 });
  const { data: privileges, error } = await ctx.admin
    .from("technique_practitioner_privileges")
    .select(`${TECHNIQUE_PRIVILEGE_SELECT},technique:technique_catalog_items!inner(code,name,group_name)`)
    .eq("organization_id", ctx.organizationId)
    .eq("credential_id", credentialId)
    .order("granted_at", { ascending: false })
    .limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (privileges ?? []).map((p: any) => p.technique_id);
  const approvalsRes = credential.department_id && ids.length
    ? await ctx.admin.from("technique_department_approvals").select("technique_id,status").eq("department_id", credential.department_id).in("technique_id", ids)
    : { data: [] as any[] };
  const approvalStatus = new Map((approvalsRes.data ?? []).map((a: any) => [a.technique_id, a.status]));
  return NextResponse.json({
    ok: true,
    department_id: credential.department_id,
    privileges: (privileges ?? []).map((p: any) => ({ ...p, department_approval: approvalStatus.get(p.technique_id) ?? null })),
  });
}

// Phân quyền thực hiện kỹ thuật cho bác sĩ. Điều kiện an toàn: kỹ thuật phải đã được PHÊ DUYỆT cho đúng khoa/phòng của bác sĩ;
// bác sĩ chưa gắn khoa thì chưa thể phân quyền (không có căn cứ phạm vi).
export async function POST(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const techniqueId = clean(body.technique_id);
  const credentialId = clean(body.credential_id);
  if (!techniqueId || !credentialId) return NextResponse.json({ error: "Chọn kỹ thuật và bác sĩ." }, { status: 400 });

  const [{ data: technique }, { data: credential }] = await Promise.all([
    ctx.admin.from("technique_catalog_items").select("id,is_active").eq("id", techniqueId).eq("organization_id", ctx.organizationId).maybeSingle(),
    ctx.admin.from("practitioner_credentials").select("id,department_id").eq("id", credentialId).eq("organization_id", ctx.organizationId).maybeSingle(),
  ]);
  if (!technique || !credential) return NextResponse.json({ error: "Không tìm thấy kỹ thuật hoặc hồ sơ bác sĩ." }, { status: 404 });
  if (!technique.is_active) return NextResponse.json({ error: "Kỹ thuật đã ngừng sử dụng." }, { status: 400 });
  if (!credential.department_id) return NextResponse.json({ error: "Hồ sơ bác sĩ chưa gắn khoa/phòng nên chưa thể phân quyền kỹ thuật." }, { status: 400 });

  const { data: approval } = await ctx.admin.from("technique_department_approvals").select("status").eq("technique_id", techniqueId).eq("department_id", credential.department_id).maybeSingle();
  if (!approval || approval.status !== "APPROVED") return NextResponse.json({ error: "Kỹ thuật này chưa được phê duyệt cho khoa/phòng của bác sĩ." }, { status: 409 });

  // Phạm vi hành nghề (TT 32/2023): kỹ thuật ngoài phạm vi chức danh vẫn có thể giao nếu người chịu trách nhiệm chuyên môn cho phép và phù hợp chứng nhận đào tạo,
  // nên không chặn cứng mà bắt buộc ghi lý do (scope_justification) và lưu vào ghi chú/nhật ký.
  const scopeRes = await ctx.admin.rpc("qlcl_practice_scope_check_v1", { p_organization_id: ctx.organizationId, p_credential_id: credentialId, p_technique_ids: [techniqueId] });
  const scopeStatus: string = (scopeRes.data as { status: string }[] | null)?.[0]?.status ?? "NO_SCOPE_CONFIG";
  const justification = cleanOrNull(body.scope_justification);
  if (scopeStatus === "OUT_OF_SCOPE" && (!justification || justification.length < 10)) {
    return NextResponse.json({ error: "Kỹ thuật nằm ngoài phạm vi hành nghề của chức danh. Nhập lý do giao kỹ thuật (tối thiểu 10 ký tự, phù hợp chứng nhận đào tạo) để tiếp tục.", code: "OUT_OF_SCOPE", requires_justification: true }, { status: 409 });
  }
  const { data: before } = await ctx.admin.from("technique_practitioner_privileges").select(TECHNIQUE_PRIVILEGE_SELECT).eq("technique_id", techniqueId).eq("credential_id", credentialId).maybeSingle();
  if (before?.status === "GRANTED") return NextResponse.json({ ok: true, privilege: before, existing: true });
  const payload = { status: "GRANTED", decision_ref: cleanOrNull(body.decision_ref), note: [cleanOrNull(body.note), scopeStatus === "OUT_OF_SCOPE" ? `Ngoài phạm vi hành nghề, lý do: ${justification}` : null].filter(Boolean).join(" | ") || null, granted_by: ctx.user.id, granted_at: new Date().toISOString(), revoked_by: null, revoked_at: null };
  const query = before
    ? ctx.admin.from("technique_practitioner_privileges").update(payload).eq("id", before.id).eq("organization_id", ctx.organizationId)
    : ctx.admin.from("technique_practitioner_privileges").insert({ ...payload, organization_id: ctx.organizationId, technique_id: techniqueId, credential_id: credentialId });
  const { data, error } = await query.select(TECHNIQUE_PRIVILEGE_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_practitioner_privileges", data.id, "TECHNIQUE_PRIVILEGE_GRANT", before ?? null, data, "Phân quyền thực hiện kỹ thuật cho bác sĩ.");
  return NextResponse.json({ ok: true, privilege: data, scope_status: scopeStatus });
}
