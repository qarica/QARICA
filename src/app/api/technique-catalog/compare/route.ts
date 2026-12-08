import { NextResponse } from "next/server";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Tỷ lệ phủ giữa Phụ lục 1/2 TT23, kỹ thuật BYT phê duyệt, cổng giám định BHYT và HIS của tổ chức.
export async function GET() {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const [compare, scope] = await Promise.all([
    ctx.admin.rpc("qlcl_technique_compare_v1", { p_organization_id: ctx.organizationId }),
    ctx.admin.rpc("qlcl_technique_scope_stats_v1", { p_organization_id: ctx.organizationId }),
  ]);
  const error = compare.error ?? scope.error;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  // Số liệu theo phạm vi kỹ thuật BYT duyệt (scope_*) ghi đè các số HIS toàn bộ (his_total...) của hàm đối chiếu cũ.
  return NextResponse.json({ ok: true, stats: { ...(compare.data as object), ...(scope.data as object) } });
}
