import { NextResponse } from "next/server";
import { COUNCIL_SELECT, clean, cleanOrNull } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad } from "@/lib/research-acceptance-server";

type P = { params: Promise<{ councilId: string }> };

async function loadCouncil(ctx: any, id: string) {
  const { data } = await ctx.admin.from("research_acceptance_councils").select(COUNCIL_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  return data as any;
}

export async function PATCH(request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { councilId } = await params;
  const current = await loadCouncil(ctx, councilId);
  if (!current) return bad("Không tìm thấy hội đồng.", 404);
  const body = await request.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (body.name !== undefined) { const n = clean(body.name); if (!n) return bad("Tên hội đồng không được để trống."); patch.name = n.slice(0, 120); }
  for (const k of ["location", "chair_name", "secretary_name", "members"]) if (body[k] !== undefined) patch[k] = cleanOrNull(body[k]);
  if (body.sort_order !== undefined) { const n = Number(body.sort_order); if (!Number.isInteger(n) || n < 1 || n > 100) return bad("Thứ tự không hợp lệ."); patch.sort_order = n; }
  if (!Object.keys(patch).length) return bad("Không có thay đổi.");
  const { data, error } = await ctx.admin.from("research_acceptance_councils").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", councilId).eq("organization_id", ctx.organizationId).select(COUNCIL_SELECT).single();
  if (error) return bad(error.message);
  await acceptanceAudit(ctx, "research_acceptance_councils", councilId, "RESEARCH_ACCEPTANCE_COUNCIL_UPDATE", current, data, "Cập nhật hội đồng nghiệm thu.");
  return NextResponse.json({ ok: true, council: data });
}

// Xóa hội đồng: hồ sơ đã phân bổ trở về "chưa phân bổ" (bỏ luôn thứ tự và giờ báo cáo).
export async function DELETE(_request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { councilId } = await params;
  const current = await loadCouncil(ctx, councilId);
  if (!current) return bad("Không tìm thấy hội đồng.", 404);
  const { error: clrErr } = await ctx.admin.from("research_acceptance_items").update({ council_id: null, present_order: null, slot_start: null, slot_end: null, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("council_id", councilId).eq("organization_id", ctx.organizationId);
  if (clrErr) return bad(clrErr.message);
  const { error } = await ctx.admin.from("research_acceptance_councils").delete().eq("id", councilId).eq("organization_id", ctx.organizationId);
  if (error) return bad(error.message);
  await acceptanceAudit(ctx, "research_acceptance_councils", councilId, "RESEARCH_ACCEPTANCE_COUNCIL_DELETE", current, null, "Xóa hội đồng nghiệm thu, hồ sơ trở về chưa phân bổ.");
  return NextResponse.json({ ok: true });
}
