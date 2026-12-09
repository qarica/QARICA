import { NextResponse } from "next/server";
import { cachedTechniqueRpc } from "@/lib/technique-cache";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Tổng quan: số kỹ thuật BV được BYT duyệt trên tổng Phụ lục 1 và Phụ lục 2 TT23, theo chương. Chỉ đọc, theo tổ chức của người gọi.
export async function GET() {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await cachedTechniqueRpc(ctx.admin, "qlcl_technique_dashboard_v1", ctx.organizationId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, ...(data as object) });
}
