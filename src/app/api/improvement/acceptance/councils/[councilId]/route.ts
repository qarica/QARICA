import { NextResponse } from "next/server";
import { COUNCIL_SELECT, clean, cleanOrNull } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad, loadCouncilMembers, syncCouncilMembers } from "@/lib/research-acceptance-server";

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
  if (body.location !== undefined) patch.location = cleanOrNull(body.location);
  if (body.sort_order !== undefined) { const n = Number(body.sort_order); if (!Number.isInteger(n) || n < 1 || n > 100) return bad("Thứ tự không hợp lệ."); patch.sort_order = n; }
  if (!Object.keys(patch).length && body.members === undefined) return bad("Không có thay đổi.");
  const before = { ...current, members: await loadCouncilMembers(ctx, councilId) };
  if (body.members !== undefined) {
    const problem = await syncCouncilMembers(ctx, councilId, body.members);
    if (problem) return bad(problem);
  }
  const { data, error } = await ctx.admin.from("research_acceptance_councils").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", councilId).eq("organization_id", ctx.organizationId).select(COUNCIL_SELECT).single();
  if (error) return bad(error.message);
  const members = await loadCouncilMembers(ctx, councilId);
  await acceptanceAudit(ctx, "research_acceptance_councils", councilId, "RESEARCH_ACCEPTANCE_COUNCIL_UPDATE", before, { ...data, members }, "Cập nhật hội đồng nghiệm thu.");
  return NextResponse.json({ ok: true, council: data, members });
}

// Xóa hội đồng: hồ sơ đã phân bổ trở về "chưa phân bổ" (bỏ luôn thứ tự và giờ báo cáo).
export async function DELETE(_request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { councilId } = await params;
  const current = await loadCouncil(ctx, councilId);
  if (!current) return bad("Không tìm thấy hội đồng.", 404);
  const members = await loadCouncilMembers(ctx, councilId);
  if (members.length) {
    const { data: used } = await ctx.admin.from("research_acceptance_scores").select("id").in("member_id", members.map((m: any) => m.id)).limit(1);
    if ((used ?? []).length) return bad("Hội đồng đã có phiếu chấm điểm. Xóa các phiếu chấm trước khi xóa hội đồng.", 409);
  }
  const { error: clrErr } = await ctx.admin.from("research_acceptance_items").update({ council_id: null, present_order: null, slot_start: null, slot_end: null, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("council_id", councilId).eq("organization_id", ctx.organizationId);
  if (clrErr) return bad(clrErr.message);
  const { error } = await ctx.admin.from("research_acceptance_councils").delete().eq("id", councilId).eq("organization_id", ctx.organizationId);
  if (error) return bad(error.message);
  await acceptanceAudit(ctx, "research_acceptance_councils", councilId, "RESEARCH_ACCEPTANCE_COUNCIL_DELETE", { ...current, members }, null, "Xóa hội đồng nghiệm thu, hồ sơ trở về chưa phân bổ.");
  return NextResponse.json({ ok: true });
}
