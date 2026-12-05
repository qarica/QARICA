import { NextResponse } from "next/server";
import { PROFESSIONS } from "@/lib/practice-scope";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Danh mục phạm vi hành nghề (TT 32/2023): thống kê theo chức danh/chuyên khoa, tỷ lệ khớp Phụ lục 1 TT23 và cấu hình phạm vi theo khoa/phòng.
export async function GET() {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const [stats, depts] = await Promise.all([
    ctx.admin.rpc("qlcl_practice_scope_stats_v1"),
    ctx.admin.from("department_practice_scopes").select("department_id,profession,specialty").eq("organization_id", ctx.organizationId).limit(2000),
  ]);
  if (stats.error) return NextResponse.json({ error: stats.error.message }, { status: 400 });
  return NextResponse.json({
    ok: true,
    professions: Object.entries(PROFESSIONS).map(([code, v]) => ({ code, ...v })),
    stats: stats.data ?? [],
    departments: depts.data ?? [],
  });
}
