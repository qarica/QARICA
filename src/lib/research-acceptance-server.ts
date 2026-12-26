import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { COUNCIL_SELECT, ITEM_SELECT, ROUND_SELECT, normalizeCriteria } from "@/lib/research-acceptance";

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
  return data ? { ...(data as any), criteria: normalizeCriteria((data as any).criteria) } : null;
}

export async function loadBundle(ctx: AcceptanceCtx, roundId: string) {
  const round = await loadRound(ctx, roundId);
  if (!round) return null;
  const [councils, items] = await Promise.all([
    ctx.admin.from("research_acceptance_councils").select(COUNCIL_SELECT).eq("round_id", roundId).eq("organization_id", ctx.organizationId).order("sort_order"),
    ctx.admin.from("research_acceptance_items").select(ITEM_SELECT).eq("round_id", roundId).eq("organization_id", ctx.organizationId),
  ]);
  return { round, councils: (councils.data ?? []) as any[], items: (items.data ?? []) as any[] };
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
