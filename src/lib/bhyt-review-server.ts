import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Mọi route /api/bhyt-review/**: đọc dùng bhyt_review.view, mọi thao tác ghi dùng bhyt_review.manage.
export async function bhytApiContext(permission: "bhyt_review.view" | "bhyt_review.manage") {
  const auth = await requireApiPermission(permission);
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error) return { ok: false as const, response: NextResponse.json({ error: error.message }, { status: 400 }) };
  if (!organizationId) return { ok: false as const, response: NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 }) };
  return { ok: true as const, admin, organizationId, user: auth.user };
}
export async function bhytAudit(admin: ReturnType<typeof createAdminClient>, actorId: string, rowId: string, action: string, oldValue: unknown, newValue: unknown, reason: string) {
  await admin.from("audit_logs").insert({ actor_user_id: actorId, table_name: "bhyt_review_findings", row_id: rowId, action_type: action, old_value: oldValue ?? null, new_value: newValue ?? null, reason, request_meta: { source: "qlcl-ui" } });
}
