import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMR_STARTER_ITEMS } from "@/lib/emr-starter-items";

// Nạp sẵn bộ hạng mục khởi đầu cho một khoa chưa có hạng mục EMR nào.
// Chỉ tạo hạng mục TODO, KHÔNG phải Go-live gate (is_go_live_gate=false) nên không nới lỏng
// điều kiện PASS (DONE + evidence + verified). Idempotent theo (khoa, tiêu đề).
export async function POST(request: Request) {
  const auth = await requireApiPermission("emr.manage");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const departmentId = String(body.department_id || "");
  if (!departmentId) return NextResponse.json({ error: "Thiếu khoa/phòng." }, { status: 400 });

  const { organizationId, error: callerError } = await callerOrganizationId(auth.supabase, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const admin = createAdminClient();
  const { data: dept } = await admin.from("departments").select("id,name,short_name").eq("id", departmentId).eq("organization_id", organizationId).eq("is_active", true).maybeSingle();
  if (!dept) return NextResponse.json({ error: "Khoa/phòng không hợp lệ." }, { status: 400 });
  const label = (dept as any).short_name || (dept as any).name;

  const { data: existing, error: existingError } = await admin.from("emr_rollout_items").select("title").eq("organization_id", organizationId).eq("owner_department_id", departmentId);
  if (existingError) return NextResponse.json({ error: existingError.message }, { status: 400 });
  const have = new Set((existing ?? []).map((x: any) => x.title));

  const rows = EMR_STARTER_ITEMS.map((x) => ({ ...x, title: `${x.title} - ${label}` })).filter((x) => !have.has(x.title)).map((x) => ({
    organization_id: organizationId,
    category: x.category,
    title: x.title,
    description: x.description,
    status: "TODO",
    priority: "MEDIUM",
    department_ids: [departmentId],
    owner_department_id: departmentId,
    is_go_live_gate: false,
    details: {},
    created_by: auth.user.id,
    updated_by: auth.user.id,
  }));
  if (!rows.length) return NextResponse.json({ ok: true, created: 0 });

  const { data, error } = await admin.from("emr_rollout_items").insert(rows).select("id");
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.user.id, table_name: "emr_rollout_items", row_id: departmentId, action_type: "EMR_SEED_DEPARTMENT", new_value: { department_id: departmentId, created: data?.length || 0 } });
  return NextResponse.json({ ok: true, created: data?.length || 0 });
}
