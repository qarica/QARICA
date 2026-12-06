import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Mọi route /api/clinical-meetings/**: đọc dùng clinical_meeting.view, mọi thao tác ghi dùng clinical_meeting.manage.
export async function meetingApiContext(permission: "clinical_meeting.view" | "clinical_meeting.manage") {
  const auth = await requireApiPermission(permission);
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error) return { ok: false as const, response: NextResponse.json({ error: error.message }, { status: 400 }) };
  if (!organizationId) return { ok: false as const, response: NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 }) };
  return { ok: true as const, admin, organizationId, user: auth.user };
}

export async function meetingAudit(admin: ReturnType<typeof createAdminClient>, actorId: string, table: string, rowId: string, action: string, oldValue: unknown, newValue: unknown, reason: string) {
  await admin.from("audit_logs").insert({ actor_user_id: actorId, table_name: table, row_id: rowId, action_type: action, old_value: oldValue ?? null, new_value: newValue ?? null, reason, request_meta: { source: "qlcl-ui" } });
}
