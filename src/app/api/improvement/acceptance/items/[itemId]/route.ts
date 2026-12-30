import { NextResponse } from "next/server";
import { CONCLUSIONS, ITEM_SELECT, cleanOrNull, isTime, parseItemInfo, sanitizeChecks, validateConclusion, type Conclusion } from "@/lib/research-acceptance";
import { acceptanceApiContext, acceptanceAudit, bad, dbError, loadRound, validDepartment } from "@/lib/research-acceptance-server";
import { parseMinutesInput } from "@/lib/research-acceptance-scoring";

type P = { params: Promise<{ itemId: string }> };
const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

async function loadItem(ctx: any, id: string) {
  const { data } = await ctx.admin.from("research_acceptance_items").select(ITEM_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  return data as any;
}

// Sửa hồ sơ: thông tin chung, phiếu kiểm tra (checks), kết luận sàng lọc, hội đồng phân bổ, thứ tự/giờ báo cáo, kết quả nghiệm thu.
// Quy tắc: chỉ hồ sơ "Đủ điều kiện" mới được phân bổ hội đồng; đổi khỏi "Đủ điều kiện" thì tự gỡ hội đồng và giờ báo cáo.
export async function PATCH(request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { itemId } = await params;
  const current = await loadItem(ctx, itemId);
  if (!current) return bad("Không tìm thấy hồ sơ.", 404);
  const round = await loadRound(ctx, current.round_id);
  if (!round) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const body = await request.json().catch(() => ({}));
  const { patch, error } = parseItemInfo(body, true);
  if (error) return bad(error);
  if (patch.department_id && !(await validDepartment(ctx, patch.department_id as string))) return bad("Khoa/phòng không hợp lệ.");
  const type = (patch.item_type ?? current.item_type) as "NCKH" | "SKCT";
  if (body.checks !== undefined || patch.item_type !== undefined) patch.checks = sanitizeChecks(body.checks !== undefined ? body.checks : current.checks, round.criteria, type);
  if (body.supplement_request !== undefined) patch.supplement_request = cleanOrNull(body.supplement_request);
  if (body.ineligible_reason !== undefined) patch.ineligible_reason = cleanOrNull(body.ineligible_reason);
  if (body.conclusion !== undefined) {
    if (body.conclusion !== null && !(CONCLUSIONS as readonly string[]).includes(body.conclusion)) return bad("Kết luận không hợp lệ.");
    patch.conclusion = body.conclusion;
  }
  const finalConclusion = (patch.conclusion !== undefined ? patch.conclusion : current.conclusion) as Conclusion | null;
  const screeningTouched = ["checks", "conclusion", "supplement_request", "ineligible_reason", "item_type"].some((k) => patch[k] !== undefined);
  if (screeningTouched) {
    const problem = validateConclusion({
      conclusion: finalConclusion, criteria: round.criteria, type,
      checks: (patch.checks ?? current.checks ?? {}) as any,
      supplement_request: (patch.supplement_request !== undefined ? patch.supplement_request : current.supplement_request) as string | null,
      ineligible_reason: (patch.ineligible_reason !== undefined ? patch.ineligible_reason : current.ineligible_reason) as string | null,
    });
    if (problem) return bad(finalConclusion === "ELIGIBLE" && patch.conclusion === undefined ? `${problem} Đổi kết luận trước khi sửa phiếu.` : problem);
    if (patch.conclusion && patch.conclusion !== current.conclusion && !current.checked_on && patch.checked_on === undefined) patch.checked_on = todayVn();
  }
  if (body.council_id !== undefined) {
    const cid = cleanOrNull(body.council_id);
    if (cid) {
      if (finalConclusion !== "ELIGIBLE") return bad("Chỉ hồ sơ đủ điều kiện mới được phân bổ hội đồng.");
      const { data: c } = await ctx.admin.from("research_acceptance_councils").select("id").eq("id", cid).eq("round_id", current.round_id).maybeSingle();
      if (!c) return bad("Hội đồng không thuộc đợt này.");
    }
    if (cid !== current.council_id) {
      patch.council_id = cid;
      patch.slot_start = null; patch.slot_end = null;
      if (cid) {
        const { data: last } = await ctx.admin.from("research_acceptance_items").select("present_order").eq("council_id", cid).order("present_order", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
        patch.present_order = ((last as any)?.present_order ?? 0) + 1;
      } else patch.present_order = null;
    }
  }
  if (finalConclusion !== "ELIGIBLE" && (current.council_id || patch.council_id)) { patch.council_id = null; patch.present_order = null; patch.slot_start = null; patch.slot_end = null; }
  // Hồ sơ đã có phiếu chấm thì giữ nguyên hội đồng (phiếu gắn với thành viên của hội đồng đó).
  if (patch.council_id !== undefined && patch.council_id !== current.council_id) {
    const { count } = await ctx.admin.from("research_acceptance_scores").select("id", { count: "exact", head: true }).eq("item_id", itemId);
    if ((count ?? 0) > 0) return bad("Hồ sơ đã có phiếu chấm điểm của hội đồng hiện tại. Xóa các phiếu chấm trước khi chuyển hoặc gỡ hội đồng.", 409);
  }
  const minutes = parseMinutesInput(body);
  if (minutes.error) return bad(minutes.error);
  Object.assign(patch, minutes.patch);
  if (body.save_minutes === true) patch.minutes_saved_at = new Date().toISOString();
  for (const k of ["slot_start", "slot_end"]) if (body[k] !== undefined) { const v = cleanOrNull(body[k]); if (v && !isTime(v)) return bad("Giờ báo cáo không hợp lệ (hh:mm)."); patch[k] = v; }
  if (body.present_order !== undefined) { const n = body.present_order === null || body.present_order === "" ? null : Number(body.present_order); if (n !== null && (!Number.isInteger(n) || n < 1 || n > 500)) return bad("Thứ tự báo cáo không hợp lệ."); patch.present_order = n; }
  const ss = (patch.slot_start !== undefined ? patch.slot_start : current.slot_start) as string | null;
  const se = (patch.slot_end !== undefined ? patch.slot_end : current.slot_end) as string | null;
  if (ss && se && String(se).slice(0, 5) <= String(ss).slice(0, 5)) return bad("Giờ kết thúc báo cáo phải sau giờ bắt đầu.");
  if (!Object.keys(patch).length) return bad("Không có thay đổi.");
  const { data, error: upErr } = await ctx.admin.from("research_acceptance_items").update({ ...patch, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", itemId).eq("organization_id", ctx.organizationId).select(ITEM_SELECT).single();
  if (upErr) return dbError(upErr.message);
  const action = patch.conclusion !== undefined ? "RESEARCH_ACCEPTANCE_SCREENING" : patch.council_id !== undefined ? "RESEARCH_ACCEPTANCE_ASSIGN" : body.save_minutes === true ? "RESEARCH_ACCEPTANCE_MINUTES" : patch.decision_no !== undefined || patch.decision_date !== undefined ? "RESEARCH_ACCEPTANCE_DECISION" : "RESEARCH_ACCEPTANCE_ITEM_UPDATE";
  await acceptanceAudit(ctx, "research_acceptance_items", itemId, action, current, data, "Cập nhật hồ sơ nghiệm thu NCKH/SKCT.");
  return NextResponse.json({ ok: true, item: data });
}

export async function DELETE(_request: Request, { params }: P) {
  const ctx = await acceptanceApiContext("projects.manage");
  if (!ctx.ok) return ctx.response;
  const { itemId } = await params;
  const current = await loadItem(ctx, itemId);
  if (!current) return bad("Không tìm thấy hồ sơ.", 404);
  const { error } = await ctx.admin.from("research_acceptance_items").delete().eq("id", itemId).eq("organization_id", ctx.organizationId);
  if (error) return bad(error.message);
  await acceptanceAudit(ctx, "research_acceptance_items", itemId, "RESEARCH_ACCEPTANCE_ITEM_DELETE", current, null, "Xóa hồ sơ nghiệm thu NCKH/SKCT.");
  return NextResponse.json({ ok: true });
}
