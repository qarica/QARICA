import { NextResponse } from "next/server";
import { COUNCIL_SELECT, clean, cleanOrNull } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad, loadCouncilMembers, loadRound, syncCouncilMembers } from "@/lib/research-acceptance-server";

export async function POST(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  if (!(await loadRound(ctx, roundId))) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const body = await request.json().catch(() => ({}));
  const { data: last } = await ctx.admin.from("research_acceptance_councils").select("sort_order").eq("round_id", roundId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const order = ((last as any)?.sort_order ?? 0) + 1;
  const row = { organization_id: ctx.organizationId, round_id: roundId, sort_order: order, name: clean(body.name).slice(0, 120) || `Hội đồng ${order}`, location: cleanOrNull(body.location) };
  const { data, error } = await ctx.admin.from("research_acceptance_councils").insert(row).select(COUNCIL_SELECT).single();
  if (error) return bad(error.message);
  if (body.members !== undefined) {
    const problem = await syncCouncilMembers(ctx, data.id, body.members);
    if (problem) { await ctx.admin.from("research_acceptance_councils").delete().eq("id", data.id); return bad(problem); }
  }
  const members = await loadCouncilMembers(ctx, data.id);
  await acceptanceAudit(ctx, "research_acceptance_councils", data.id, "RESEARCH_ACCEPTANCE_COUNCIL_CREATE", null, { ...data, members }, "Thêm hội đồng nghiệm thu.");
  return NextResponse.json({ ok: true, council: data, members });
}
