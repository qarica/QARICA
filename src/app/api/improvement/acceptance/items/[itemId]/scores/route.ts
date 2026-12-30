import { NextResponse } from "next/server";
import { ITEM_SELECT, cleanOrNull } from "@/lib/research-acceptance";
import { MEMBER_SELECT, SCORE_SELECT, validateScores } from "@/lib/research-acceptance-scoring";
import { acceptanceApiContext, acceptanceAudit, bad, loadRound } from "@/lib/research-acceptance-server";

// Lưu (tạo hoặc sửa) phiếu chấm điểm của một thành viên hội đồng cho một hồ sơ.
// Chỉ thành viên có quyền chấm điểm của đúng hội đồng được phân bổ; phải chấm đủ mọi mục, điểm trong khung tối đa.
export async function POST(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { itemId } = await params;
  const { data: item } = await ctx.admin.from("research_acceptance_items").select(ITEM_SELECT).eq("id", itemId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!item) return bad("Không tìm thấy hồ sơ.", 404);
  if (!(item as any).council_id) return bad("Hồ sơ chưa được phân bổ hội đồng nên chưa chấm điểm được.");
  const round = await loadRound(ctx, (item as any).round_id);
  if (!round) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const body = await request.json().catch(() => ({}));
  const memberId = cleanOrNull(body.member_id);
  if (!memberId) return bad("Chọn thành viên chấm điểm.");
  const { data: member } = await ctx.admin.from("research_acceptance_council_members").select(MEMBER_SELECT).eq("id", memberId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!member || (member as any).council_id !== (item as any).council_id) return bad("Thành viên không thuộc hội đồng của hồ sơ này.");
  if (!(member as any).is_scorer) return bad(`${(member as any).full_name} không chấm điểm trong hội đồng này.`);
  const form = round.score_forms[(item as any).item_type as "NCKH" | "SKCT"];
  const { scores, total, error } = validateScores(form, body.scores);
  if (error) return bad(error);
  const comment = cleanOrNull(body.comment)?.slice(0, 4000) ?? null;
  const { data: existing } = await ctx.admin.from("research_acceptance_scores").select(SCORE_SELECT).eq("item_id", itemId).eq("member_id", memberId).maybeSingle();
  const now = new Date().toISOString();
  const res = existing
    ? await ctx.admin.from("research_acceptance_scores").update({ scores, total, comment, updated_by: ctx.user.id, updated_at: now }).eq("id", (existing as any).id).select(SCORE_SELECT).single()
    : await ctx.admin.from("research_acceptance_scores").insert({ organization_id: ctx.organizationId, item_id: itemId, member_id: memberId, scores, total, comment, created_by: ctx.user.id, updated_by: ctx.user.id }).select(SCORE_SELECT).single();
  if (res.error) return bad(res.error.message);
  await acceptanceAudit(ctx, "research_acceptance_scores", (res.data as any).id, existing ? "RESEARCH_ACCEPTANCE_SCORE_UPDATE" : "RESEARCH_ACCEPTANCE_SCORE_CREATE", existing ?? null, res.data, `Phiếu chấm điểm của ${(member as any).full_name}.`);
  return NextResponse.json({ ok: true, score: { ...(res.data as any), total: Number((res.data as any).total) } });
}
