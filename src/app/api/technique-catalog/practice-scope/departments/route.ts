import { NextResponse } from "next/server";
import { PROFESSIONS } from "@/lib/practice-scope";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

// Đặt phạm vi hành nghề mặc định của khoa/phòng (thay toàn bộ danh sách chức danh/chuyên khoa của khoa đó).
export async function PUT(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const departmentId = clean(body.department_id);
  const scopes = Array.isArray(body.scopes) ? body.scopes : [];
  if (!departmentId) return NextResponse.json({ error: "Thiếu khoa/phòng." }, { status: 400 });
  const rows: { profession: string; specialty: string }[] = [];
  for (const s of scopes.slice(0, 50)) {
    const profession = clean(s?.profession);
    if (!(profession in PROFESSIONS)) return NextResponse.json({ error: "Chức danh không hợp lệ." }, { status: 400 });
    const specialty = profession === "BS_CHUYEN_KHOA" ? clean(s?.specialty) : "";
    if (!rows.some((r) => r.profession === profession && r.specialty === specialty)) rows.push({ profession, specialty });
  }
  const { data: dept } = await ctx.admin.from("departments").select("id").eq("id", departmentId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!dept) return NextResponse.json({ error: "Không tìm thấy khoa/phòng." }, { status: 404 });
  const { data: before } = await ctx.admin.from("department_practice_scopes").select("profession,specialty").eq("organization_id", ctx.organizationId).eq("department_id", departmentId);
  const del = await ctx.admin.from("department_practice_scopes").delete().eq("organization_id", ctx.organizationId).eq("department_id", departmentId);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  if (rows.length) {
    const ins = await ctx.admin.from("department_practice_scopes").insert(rows.map((r) => ({ ...r, organization_id: ctx.organizationId, department_id: departmentId, created_by: ctx.user.id })));
    if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  }
  await techniqueAudit(ctx.admin, ctx.user.id, "department_practice_scopes", departmentId, "PRACTICE_SCOPE_DEPARTMENT_SET", before ?? null, rows, "Đặt phạm vi hành nghề mặc định của khoa/phòng.");
  return NextResponse.json({ ok: true, scopes: rows });
}
