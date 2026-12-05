import { NextResponse } from "next/server";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Tỷ lệ phủ giữa Phụ lục 1/2 TT23, kỹ thuật BYT phê duyệt, cổng giám định BHYT và HIS của tổ chức.
export async function GET() {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.rpc("qlcl_technique_compare_v1", { p_organization_id: ctx.organizationId });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, stats: data });
}
