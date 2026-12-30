import { NextResponse } from "next/server";
import { DEFAULT_CRITERIA, ROUND_SELECT, parseRoundInput } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad } from "@/lib/research-acceptance-server";
import { DEFAULT_SCORE_FORMS } from "@/lib/research-acceptance-scoring";

// Danh sách đợt nghiệm thu NCKH/SKCT của tổ chức (mới nhất trước) kèm số hồ sơ từng đợt.
export async function GET() {
  const ctx = await acceptanceApiContext("projects.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.from("research_acceptance_rounds").select("id,work_year,title,session_date,status,updated_at").eq("organization_id", ctx.organizationId).order("work_year", { ascending: false }).order("created_at", { ascending: false });
  if (error) return bad(error.message);
  const ids = (data ?? []).map((r: any) => r.id);
  const { data: items } = ids.length ? await ctx.admin.from("research_acceptance_items").select("round_id").in("round_id", ids) : { data: [] as any[] };
  const count = new Map<string, number>();
  for (const it of (items ?? []) as any[]) count.set(it.round_id, (count.get(it.round_id) ?? 0) + 1);
  return NextResponse.json({ ok: true, rounds: (data ?? []).map((r: any) => ({ ...r, item_count: count.get(r.id) ?? 0 })) });
}

// Tạo đợt: chép bộ tiêu chí phiếu kiểm tra và phiếu chấm điểm mặc định vào đợt và tạo sẵn số hội đồng yêu cầu (mặc định 2).
export async function POST(request: Request) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const { patch, error } = parseRoundInput(body, false);
  if (error) return bad(error);
  const councilCount = body.council_count === undefined || body.council_count === "" ? 2 : Number(body.council_count);
  if (!Number.isInteger(councilCount) || councilCount < 0 || councilCount > 10) return bad("Số hội đồng không hợp lệ (0–10).");
  const row = { ...patch, organization_id: ctx.organizationId, criteria: DEFAULT_CRITERIA, score_forms: DEFAULT_SCORE_FORMS, created_by: ctx.user.id, updated_by: ctx.user.id };
  const { data, error: insErr } = await ctx.admin.from("research_acceptance_rounds").insert(row).select(ROUND_SELECT).single();
  if (insErr) return bad(insErr.message);
  const councils = Array.isArray(body.councils) ? body.councils.slice(0, 10) : [];
  if (councilCount > 0) {
    const rows = Array.from({ length: councilCount }, (_, i) => ({
      organization_id: ctx.organizationId, round_id: data.id, sort_order: i + 1,
      name: (typeof councils[i]?.name === "string" && councils[i].name.trim()) || `Hội đồng ${i + 1}`,
      location: (typeof councils[i]?.location === "string" && councils[i].location.trim()) || null,
    }));
    const { error: cErr } = await ctx.admin.from("research_acceptance_councils").insert(rows);
    if (cErr) return bad(cErr.message);
  }
  await acceptanceAudit(ctx, "research_acceptance_rounds", data.id, "RESEARCH_ACCEPTANCE_ROUND_CREATE", null, data, "Tạo đợt nghiệm thu NCKH/SKCT.");
  return NextResponse.json({ ok: true, round: data });
}
