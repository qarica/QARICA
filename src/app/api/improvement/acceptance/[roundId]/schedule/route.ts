import { NextResponse } from "next/server";
import { buildSchedule, councilOrder, distributeToCouncils } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad, loadBundle, type AcceptanceCtx } from "@/lib/research-acceptance-server";

// Phân bổ và xếp lịch báo cáo:
//   { action: "distribute" }                      chia hồ sơ đủ điều kiện chưa có hội đồng vào các hội đồng (ít hồ sơ nhất trước)
//   { action: "schedule", council_id? }           xếp giờ lần lượt theo thứ tự (một hội đồng hoặc tất cả)
//   { action: "reorder", council_id, ids: [...] } đổi thứ tự báo cáo trong một hội đồng rồi xếp lại giờ
async function scheduleCouncil(ctx: AcceptanceCtx, round: any, items: any[], councilId: string) {
  const ordered = councilOrder(items.filter((it) => it.council_id === councilId));
  const slots = buildSchedule(ordered.map((it) => it.id), round);
  for (const s of slots) {
    const { error } = await ctx.admin.from("research_acceptance_items").update({ present_order: s.order, slot_start: s.start, slot_end: s.end, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", s.id).eq("organization_id", ctx.organizationId);
    if (error) throw new Error(error.message);
  }
  return slots.filter((s) => s.overflow).length;
}

export async function POST(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const bundle = await loadBundle(ctx, roundId);
  if (!bundle) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const body = await request.json().catch(() => ({}));
  const councilIds = bundle.councils.map((c) => c.id);
  try {
    if (body.action === "distribute") {
      if (!councilIds.length) return bad("Đợt chưa có hội đồng nào.");
      const eligible = bundle.items.filter((it) => it.conclusion === "ELIGIBLE");
      const moves = distributeToCouncils(eligible, councilIds);
      for (const m of moves) {
        const { error } = await ctx.admin.from("research_acceptance_items").update({ council_id: m.council_id, present_order: null, slot_start: null, slot_end: null, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", m.id).eq("organization_id", ctx.organizationId);
        if (error) return bad(error.message);
      }
      const fresh = await loadBundle(ctx, roundId);
      let overflow = 0;
      for (const cid of councilIds) overflow += await scheduleCouncil(ctx, fresh!.round, fresh!.items, cid);
      await acceptanceAudit(ctx, "research_acceptance_rounds", roundId, "RESEARCH_ACCEPTANCE_DISTRIBUTE", null, { moves }, `Chia ${moves.length} hồ sơ đủ điều kiện vào hội đồng.`);
      return NextResponse.json({ ok: true, moved: moves.length, overflow, ...(await loadBundle(ctx, roundId)) });
    }
    if (body.action === "schedule") {
      const targets = body.council_id ? [String(body.council_id)] : councilIds;
      if (targets.some((t) => !councilIds.includes(t))) return bad("Hội đồng không thuộc đợt này.");
      let overflow = 0;
      for (const cid of targets) overflow += await scheduleCouncil(ctx, bundle.round, bundle.items, cid);
      await acceptanceAudit(ctx, "research_acceptance_rounds", roundId, "RESEARCH_ACCEPTANCE_SCHEDULE", null, { councils: targets }, "Xếp giờ báo cáo nghiệm thu.");
      return NextResponse.json({ ok: true, overflow, ...(await loadBundle(ctx, roundId)) });
    }
    if (body.action === "reorder") {
      const cid = String(body.council_id ?? "");
      if (!councilIds.includes(cid)) return bad("Hội đồng không thuộc đợt này.");
      const ids: string[] = Array.isArray(body.ids) ? body.ids.map(String) : [];
      const inCouncil = bundle.items.filter((it) => it.council_id === cid).map((it) => it.id);
      if (ids.length !== inCouncil.length || new Set(ids).size !== ids.length || ids.some((id) => !inCouncil.includes(id))) return bad("Danh sách thứ tự không khớp hồ sơ của hội đồng.");
      const slots = buildSchedule(ids, bundle.round);
      for (const s of slots) {
        const { error } = await ctx.admin.from("research_acceptance_items").update({ present_order: s.order, slot_start: s.start, slot_end: s.end, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", s.id).eq("organization_id", ctx.organizationId);
        if (error) return bad(error.message);
      }
      await acceptanceAudit(ctx, "research_acceptance_councils", cid, "RESEARCH_ACCEPTANCE_REORDER", null, { ids }, "Đổi thứ tự báo cáo trong hội đồng.");
      return NextResponse.json({ ok: true, overflow: slots.filter((s) => s.overflow).length, ...(await loadBundle(ctx, roundId)) });
    }
  } catch (e: any) {
    return bad(e?.message || "Không xếp được lịch.");
  }
  return bad("Thao tác không hợp lệ.");
}
