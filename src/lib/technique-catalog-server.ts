import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Mọi route /api/technique-catalog/**: đọc dùng technique_catalog.view, mọi thao tác ghi dùng technique_catalog.manage.
export async function techniqueApiContext(permission: "technique_catalog.view" | "technique_catalog.manage") {
  const auth = await requireApiPermission(permission);
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error) return { ok: false as const, response: NextResponse.json({ error: error.message }, { status: 400 }) };
  if (!organizationId) return { ok: false as const, response: NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 }) };
  return { ok: true as const, admin, organizationId, user: auth.user };
}

export async function techniqueAudit(admin: ReturnType<typeof createAdminClient>, actorId: string, table: string, rowId: string, action: string, oldValue: unknown, newValue: unknown, reason: string) {
  await admin.from("audit_logs").insert({
    actor_user_id: actorId,
    table_name: table,
    row_id: rowId,
    action_type: action,
    old_value: oldValue ?? null,
    new_value: newValue ?? null,
    reason,
    request_meta: { source: "qlcl-ui" },
  });
}
