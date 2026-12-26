import { NextResponse } from "next/server";
import { ROUND_SELECT, parseRoundInput } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad, loadBundle, loadRound } from "@/lib/research-acceptance-server";

type P = { params: Promise<{ roundId: string }> };

// Toàn bộ dữ liệu một đợt: thông tin đợt + hội đồng + hồ sơ (kèm phiếu kiểm tra).
export async function GET(_request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.view");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const bundle = await loadBundle(ctx, roundId);
  if (!bundle) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  return NextResponse.json({ ok: true, ...bundle });
}

export async function PATCH(request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const current = await loadRound(ctx, roundId);
  if (!current) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const body = await request.json().catch(() => ({}));
  const { patch, error } = parseRoundInput(body, true);
  if (error) return bad(error);
  // Kiểm tra lại các cặp giờ/ngày sau khi ghép với giá trị đang lưu.
  const merged = { ...current, ...patch } as any;
  if (String(merged.day_end).slice(0, 5) <= String(merged.day_start).slice(0, 5)) return bad("Giờ kết thúc phải sau giờ bắt đầu.");
  if (Boolean(merged.lunch_start) !== Boolean(merged.lunch_end)) return bad("Nhập đủ giờ nghỉ trưa (bắt đầu và kết thúc) hoặc bỏ trống cả hai.");
  if (merged.lunch_start && String(merged.lunch_end).slice(0, 5) <= String(merged.lunch_start).slice(0, 5)) return bad("Giờ nghỉ trưa kết thúc phải sau giờ bắt đầu.");
  if (merged.submit_deadline && merged.supplement_deadline && merged.supplement_deadline < merged.submit_deadline) return bad("Hạn bổ sung phải sau hạn nộp.");
  if (!Object.keys(patch).length) return bad("Không có thay đổi.");
  const { data, error: upErr } = await ctx.admin.from("research_acceptance_rounds").update({ ...patch, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", roundId).eq("organization_id", ctx.organizationId).select(ROUND_SELECT).single();
  if (upErr) return bad(upErr.message);
  await acceptanceAudit(ctx, "research_acceptance_rounds", roundId, "RESEARCH_ACCEPTANCE_ROUND_UPDATE", current, data, "Cập nhật đợt nghiệm thu NCKH/SKCT.");
  return NextResponse.json({ ok: true, round: data });
}

// Xóa đợt chỉ khi chưa có hồ sơ nào (tránh mất phiếu kiểm tra đã nhập).
export async function DELETE(_request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const current = await loadRound(ctx, roundId);
  if (!current) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const { count } = await ctx.admin.from("research_acceptance_items").select("id", { count: "exact", head: true }).eq("round_id", roundId).eq("organization_id", ctx.organizationId);
  if ((count ?? 0) > 0) return bad("Đợt đã có hồ sơ. Xóa hết hồ sơ trước khi xóa đợt.", 409);
  const { error } = await ctx.admin.from("research_acceptance_rounds").delete().eq("id", roundId).eq("organization_id", ctx.organizationId);
  if (error) return bad(error.message);
  await acceptanceAudit(ctx, "research_acceptance_rounds", roundId, "RESEARCH_ACCEPTANCE_ROUND_DELETE", current, null, "Xóa đợt nghiệm thu NCKH/SKCT chưa có hồ sơ.");
  return NextResponse.json({ ok: true });
}
