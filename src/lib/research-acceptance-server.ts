import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { COUNCIL_SELECT, ITEM_SELECT, ROUND_SELECT, normalizeCriteria } from "@/lib/research-acceptance";
import { MEMBER_SELECT, SCORE_SELECT, normalizeDecisionSettings, normalizeScoreForms, parseMembersInput } from "@/lib/research-acceptance-scoring";

// Mọi route /api/improvement/acceptance/**: đọc dùng projects.view (QLCL, Ban Giám đốc), mọi thao tác ghi dùng projects.manage (Tổ QLCL).
// Cùng nhóm quyền với Đề án/Đề xuất cải tiến nên không tạo quyền mới.
export async function acceptanceApiContext(permission: "projects.view" | "projects.manage") {
  let auth = await requireApiPermission(permission);
  // Người có projects.manage luôn được đọc, kể cả khi vai trò không gán riêng projects.view.
  if (!auth.ok && permission === "projects.view" && auth.response.status === 403) auth = await requireApiPermission("projects.manage");
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error) return { ok: false as const, response: NextResponse.json({ error: error.message }, { status: 400 }) };
  if (!organizationId) return { ok: false as const, response: NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 }) };
  return { ok: true as const, admin, organizationId, user: auth.user };
}

export type AcceptanceCtx = Extract<Awaited<ReturnType<typeof acceptanceApiContext>>, { ok: true }>;

export async function acceptanceAudit(ctx: AcceptanceCtx, table: string, rowId: string, action: string, oldValue: unknown, newValue: unknown, reason: string) {
  await ctx.admin.from("audit_logs").insert({ actor_user_id: ctx.user.id, table_name: table, row_id: rowId, action_type: action, old_value: oldValue ?? null, new_value: newValue ?? null, reason, request_meta: { source: "qlcl-ui", module: "research_acceptance" } });
}

export async function loadRound(ctx: AcceptanceCtx, id: string) {
  const { data } = await ctx.admin.from("research_acceptance_rounds").select(ROUND_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  return data ? { ...(data as any), criteria: normalizeCriteria((data as any).criteria), score_forms: normalizeScoreForms((data as any).score_forms), decision_settings: normalizeDecisionSettings((data as any).decision_settings) } : null;
}

export async function loadBundle(ctx: AcceptanceCtx, roundId: string) {
  const round = await loadRound(ctx, roundId);
  if (!round) return null;
  const [councils, items] = await Promise.all([
    ctx.admin.from("research_acceptance_councils").select(COUNCIL_SELECT).eq("round_id", roundId).eq("organization_id", ctx.organizationId).order("sort_order"),
    ctx.admin.from("research_acceptance_items").select(ITEM_SELECT).eq("round_id", roundId).eq("organization_id", ctx.organizationId),
  ]);
  const councilIds = ((councils.data ?? []) as any[]).map((c) => c.id);
  const itemIds = ((items.data ?? []) as any[]).map((i) => i.id);
  const [members, scores] = await Promise.all([
    councilIds.length ? ctx.admin.from("research_acceptance_council_members").select(MEMBER_SELECT).in("council_id", councilIds).eq("organization_id", ctx.organizationId) : Promise.resolve({ data: [] as any[] }),
    itemIds.length ? ctx.admin.from("research_acceptance_scores").select(SCORE_SELECT).in("item_id", itemIds).eq("organization_id", ctx.organizationId) : Promise.resolve({ data: [] as any[] }),
  ]);
  return { round, councils: (councils.data ?? []) as any[], items: (items.data ?? []) as any[], members: ((members as any).data ?? []) as any[], scores: (((scores as any).data ?? []) as any[]).map((s) => ({ ...s, total: Number(s.total) })) };
}

export async function validDepartment(ctx: AcceptanceCtx, id: string | null) {
  if (!id) return true;
  const { data } = await ctx.admin.from("departments").select("id").eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  return Boolean(data);
}

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Lỗi trùng mã số (chỉ mục duy nhất theo đợt) → câu tiếng Việt dễ hiểu.
export function dbError(message: string) {
  if (/research_acceptance_items_round_code_uidx|duplicate key/i.test(message)) return bad("Mã số này đã có trong đợt nghiệm thu.");
  return bad(message);
}

// Lưu thành phần hội đồng theo danh sách gửi lên: sửa người đã có (theo id), thêm người mới, xóa người bị bỏ.
// Không xóa được người đã có phiếu chấm điểm (phải xóa phiếu chấm trước) để điểm trung bình không đổi ngầm.
export async function syncCouncilMembers(ctx: AcceptanceCtx, councilId: string, raw: unknown): Promise<string | null> {
  const { members, error } = parseMembersInput(raw);
  if (error) return error;
  const { data: current } = await ctx.admin.from("research_acceptance_council_members").select(MEMBER_SELECT).eq("council_id", councilId).eq("organization_id", ctx.organizationId);
  const existing = new Map(((current ?? []) as any[]).map((m) => [m.id, m]));
  const keep = new Set(members.map((m) => m.id).filter((id): id is string => Boolean(id && existing.has(id))));
  const removed = [...existing.keys()].filter((id) => !keep.has(id));
  if (removed.length) {
    const { data: used } = await ctx.admin.from("research_acceptance_scores").select("member_id").in("member_id", removed).limit(1);
    if ((used ?? []).length) { const who = existing.get((used as any[])[0].member_id); return `${who?.full_name ?? "Thành viên này"} đã có phiếu chấm điểm. Xóa phiếu chấm của người này trước khi bỏ khỏi hội đồng.`; }
    const { error: delErr } = await ctx.admin.from("research_acceptance_council_members").delete().in("id", removed).eq("organization_id", ctx.organizationId);
    if (delErr) return delErr.message;
  }
  for (const m of members) {
    const row = { full_name: m.full_name, role: m.role, is_scorer: m.is_scorer, sort_order: m.sort_order, updated_at: new Date().toISOString() };
    if (m.id && existing.has(m.id)) {
      const old = existing.get(m.id);
      if (old.is_scorer && !m.is_scorer) {
        const { data: used } = await ctx.admin.from("research_acceptance_scores").select("id").eq("member_id", m.id).limit(1);
        if ((used ?? []).length) return `${m.full_name} đã có phiếu chấm điểm, không chuyển sang không chấm điểm được.`;
      }
      const { error: upErr } = await ctx.admin.from("research_acceptance_council_members").update(row).eq("id", m.id).eq("organization_id", ctx.organizationId);
      if (upErr) return upErr.message;
    } else {
      const { error: insErr } = await ctx.admin.from("research_acceptance_council_members").insert({ ...row, organization_id: ctx.organizationId, council_id: councilId });
      if (insErr) return insErr.message;
    }
  }
  return null;
}

export async function loadCouncilMembers(ctx: AcceptanceCtx, councilId: string) {
  const { data } = await ctx.admin.from("research_acceptance_council_members").select(MEMBER_SELECT).eq("council_id", councilId).eq("organization_id", ctx.organizationId);
  return (data ?? []) as any[];
}
