import { NextResponse } from "next/server";
import { PROFESSIONS } from "@/lib/practice-scope";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

// Đặt chức danh hành nghề (một chức danh đăng ký/người) và các chuyên khoa được cấp chứng chỉ của một hồ sơ. profession rỗng = dùng phạm vi của khoa.
export async function PUT(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const credentialId = clean(body.credential_id);
  const profession = clean(body.profession) || null;
  if (!credentialId) return NextResponse.json({ error: "Thiếu hồ sơ bác sĩ." }, { status: 400 });
  if (profession && !(profession in PROFESSIONS)) return NextResponse.json({ error: "Chức danh không hợp lệ." }, { status: 400 });
  const specialties = profession === "BS_CHUYEN_KHOA" && Array.isArray(body.specialties) ? [...new Set<string>(body.specialties.map((s: unknown) => clean(s)).filter(Boolean))].slice(0, 20) : [];
  const { data: before } = await ctx.admin.from("practitioner_credentials").select("id,practice_profession,practice_specialties").eq("id", credentialId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!before) return NextResponse.json({ error: "Không tìm thấy hồ sơ bác sĩ." }, { status: 404 });
  const { data, error } = await ctx.admin.from("practitioner_credentials").update({ practice_profession: profession, practice_specialties: specialties, updated_by: ctx.user.id }).eq("id", credentialId).eq("organization_id", ctx.organizationId).select("id,practice_profession,practice_specialties").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "practitioner_credentials", credentialId, "PRACTICE_SCOPE_CREDENTIAL_SET", before, data, "Đặt phạm vi hành nghề của hồ sơ bác sĩ.");
  return NextResponse.json({ ok: true, credential: data });
}
