import { NextResponse } from "next/server";
import { SCORE_SELECT } from "@/lib/research-acceptance-scoring";
import { acceptanceApiContext, acceptanceAudit, bad } from "@/lib/research-acceptance-server";

// Xóa một phiếu chấm điểm (nhập nhầm người chấm, hoặc để chuyển hồ sơ sang hội đồng khác).
export async function DELETE(_request: Request, { params }: { params: Promise<{ scoreId: string }> }) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { scoreId } = await params;
  const { data: current } = await ctx.admin.from("research_acceptance_scores").select(SCORE_SELECT).eq("id", scoreId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!current) return bad("Không tìm thấy phiếu chấm.", 404);
  const { error } = await ctx.admin.from("research_acceptance_scores").delete().eq("id", scoreId).eq("organization_id", ctx.organizationId);
  if (error) return bad(error.message);
  await acceptanceAudit(ctx, "research_acceptance_scores", scoreId, "RESEARCH_ACCEPTANCE_SCORE_DELETE", current, null, "Xóa phiếu chấm điểm nghiệm thu.");
  return NextResponse.json({ ok: true });
}
