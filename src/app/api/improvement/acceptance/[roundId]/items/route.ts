import { NextResponse } from "next/server";
import { ITEM_SELECT, parseItemInfo, sanitizeChecks } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad, dbError, loadRound, validDepartment } from "@/lib/research-acceptance-server";

// Thêm hồ sơ: một hồ sơ ({...}) hoặc nhiều hồ sơ cùng lúc ({ items: [...] }, dùng khi dán danh sách từ Excel).
// Nhập nhiều: dòng lỗi được trả lại kèm số dòng, các dòng hợp lệ vẫn được thêm; trùng mã số trong đợt bị bỏ qua.
export async function POST(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const round = await loadRound(ctx, roundId);
  if (!round) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const body = await request.json().catch(() => ({}));
  const bulk = Array.isArray(body.items);
  const inputs: Record<string, unknown>[] = bulk ? body.items.slice(0, 300) : [body];
  if (!inputs.length) return bad("Danh sách trống.");
  const { data: existing } = await ctx.admin.from("research_acceptance_items").select("reg_code").eq("round_id", roundId);
  const codes = new Set(((existing ?? []) as any[]).map((r) => String(r.reg_code ?? "").trim().toLowerCase()).filter(Boolean));
  const rows: Record<string, unknown>[] = [];
  const errors: { index: number; error: string }[] = [];
  for (const [index, input] of inputs.entries()) {
    const { patch, error } = parseItemInfo(input ?? {}, false);
    if (error) { errors.push({ index, error }); continue; }
    if (patch.department_id && !(await validDepartment(ctx, patch.department_id as string))) { errors.push({ index, error: "Khoa/phòng không hợp lệ." }); continue; }
    const code = String(patch.reg_code ?? "").trim().toLowerCase();
    if (code && codes.has(code)) { errors.push({ index, error: `Mã số ${patch.reg_code} đã có trong đợt.` }); continue; }
    if (code) codes.add(code);
    const checks = sanitizeChecks((input as any)?.checks, round.criteria, patch.item_type as any);
    rows.push({ ...patch, checks, organization_id: ctx.organizationId, round_id: roundId, created_by: ctx.user.id, updated_by: ctx.user.id });
  }
  if (!bulk && errors.length) return bad(errors[0].error);
  if (!rows.length) return NextResponse.json({ ok: false, error: "Không có dòng hợp lệ để thêm.", errors }, { status: 400 });
  const { data, error } = await ctx.admin.from("research_acceptance_items").insert(rows).select(ITEM_SELECT);
  if (error) return dbError(error.message);
  for (const it of (data ?? []) as any[]) await acceptanceAudit(ctx, "research_acceptance_items", it.id, "RESEARCH_ACCEPTANCE_ITEM_CREATE", null, it, bulk ? "Thêm hồ sơ nghiệm thu từ danh sách dán." : "Thêm hồ sơ nghiệm thu.");
  return NextResponse.json({ ok: true, items: data ?? [], item: bulk ? undefined : (data ?? [])[0], errors });
}
