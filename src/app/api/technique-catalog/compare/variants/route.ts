import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Các biến thể (mã tương đương CC.NNNN.XXXX) của một kỹ thuật TT23: tên cụ thể, giá thanh toán BHYT theo NQ và việc đã áp cổng của từng biến thể.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const code = clean(new URL(request.url).searchParams.get("code"));
  if (!code) return NextResponse.json({ error: "Thiếu mã kỹ thuật." }, { status: 400 });
  const { data, error } = await ctx.admin.rpc("qlcl_technique_variants_v1", { p_organization_id: ctx.organizationId, p_code: code });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const variants = ((data ?? []) as { equiv_code: string }[]).sort((a, b) => String(a.equiv_code).localeCompare(String(b.equiv_code)));
  return NextResponse.json({ ok: true, variants });
}
