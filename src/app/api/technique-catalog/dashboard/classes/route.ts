import { NextResponse } from "next/server";
import { cachedTechniqueRpc } from "@/lib/technique-cache";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Thống kê danh mục kỹ thuật của BV theo phân loại PTTT (TT50): theo loại, theo chương, theo trạng thái áp cổng BHYT. Chỉ đọc.
export async function GET() {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await cachedTechniqueRpc(ctx.admin, "qlcl_technique_class_dashboard_v1", ctx.organizationId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, ...(data as object) });
}
