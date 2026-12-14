import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadRequestContext } from "@/lib/request-context";
import { departmentScopeOf, type BhytScope } from "@/lib/bhyt-scope";

// Mọi route /api/bhyt-review/**: đọc dùng bhyt_review.view, mọi thao tác ghi dùng bhyt_review.manage.
export async function bhytApiContext(permission: "bhyt_review.view" | "bhyt_review.manage" | "bhyt_review.respond") {
  const auth = await requireApiPermission(permission);
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error) return { ok: false as const, response: NextResponse.json({ error: error.message }, { status: 400 }) };
  if (!organizationId) return { ok: false as const, response: NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 }) };
  // Phạm vi xem: người có quyền quản lý hoặc phạm vi toàn viện xem tất cả; người còn lại chỉ thấy ca ĐÃ GỬI về khoa/phòng của mình.
  let scope: BhytScope = { all: false, departmentIds: [] };
  try {
    const context = await loadRequestContext(auth.supabase, auth.user.id, auth.user.email ?? null);
    if (context.user.organizationId !== organizationId) {
      return { ok: false as const, response: NextResponse.json({ error: "Tổ chức đã thay đổi. Vui lòng tải lại." }, { status: 403 }) };
    }
    const { data: roles, error: roleError } = await admin.from("department_user_roles").select("department_id").eq("user_id", auth.user.id).eq("is_active", true);
    if (roleError) throw roleError;
    scope = departmentScopeOf(context.user, ((roles ?? []) as { department_id: string }[]).map((r) => r.department_id));
  } catch {
    return { ok: false as const, response: NextResponse.json({ error: "Không xác minh được phạm vi truy cập." }, { status: 503 }) };
  }
  return { ok: true as const, admin, organizationId, user: auth.user, scope };
}
export async function bhytAudit(admin: ReturnType<typeof createAdminClient>, actorId: string, rowId: string, action: string, oldValue: unknown, newValue: unknown, reason: string) {
  await admin.from("audit_logs").insert({ actor_user_id: actorId, table_name: "bhyt_review_findings", row_id: rowId, action_type: action, old_value: oldValue ?? null, new_value: newValue ?? null, reason, request_meta: { source: "qlcl-ui" } });
}
