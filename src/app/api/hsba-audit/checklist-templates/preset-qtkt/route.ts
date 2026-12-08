import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { rpcErrorMessage } from "@/lib/rpc-compat";
import { findProcedureChecklistPreset } from "@/lib/procedure-checklist-presets";

// Tạo mẫu bảng kiểm QTKT (audit "QTKT nội trú") từ danh mục dựng sẵn. Chỉ tạo phiên bản Nháp để khoa chuyên môn
// rà lại; phát hành vẫn qua luồng phát hành của Quản lý HSBA. Idempotent theo (tổ chức, loại audit, tên mẫu).
const AUDIT_TYPE = "QTKT_NOI_TRU";
const CREATE_RPC = "qlcl_create_hsba_checklist_template_v1";

export async function POST(request: Request) {
  const auth = await requireApiPermission("hsba_audit.manage");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const preset = findProcedureChecklistPreset(String(body.preset_key || "").trim());
  if (!preset) return NextResponse.json({ error: "Không tìm thấy mẫu bảng kiểm QTKT." }, { status: 400 });

  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const { data: existing } = await admin
    .from("hsba_checklist_templates")
    .select("id,name")
    .eq("organization_id", organizationId)
    .eq("audit_type", AUDIT_TYPE)
    .eq("name", preset.name)
    .limit(1)
    .maybeSingle();
  if (existing) return NextResponse.json({ ok: true, existing: true, id: existing.id, name: existing.name });

  const { data: tx, error: createError } = await admin.rpc(CREATE_RPC, {
    p_actor_user_id: auth.user.id,
    p_audit_type: AUDIT_TYPE,
    p_name: preset.name,
    p_description: preset.description,
  });
  if (createError) return NextResponse.json({ error: rpcErrorMessage(createError, "Không tạo được mẫu bảng kiểm.") }, { status: 400 });
  const created = tx && typeof tx === "object" ? (tx as Record<string, unknown>) : {};
  const templateId = typeof created.id === "string" ? created.id : null;
  const versionId = typeof created.version_id === "string" ? created.version_id : null;
  if (!templateId || !versionId) return NextResponse.json({ error: "Kết quả tạo mẫu bảng kiểm không hợp lệ." }, { status: 409 });

  const rollback = async () => {
    await admin.from("hsba_checklist_items").delete().eq("checklist_version_id", versionId);
    await admin.from("hsba_checklist_groups").delete().eq("checklist_version_id", versionId);
    await admin.from("hsba_checklist_versions").delete().eq("id", versionId);
    await admin.from("hsba_checklist_templates").delete().eq("id", templateId);
  };

  const { data: groups, error: groupError } = await admin
    .from("hsba_checklist_groups")
    .insert(preset.sections.map((s, index) => ({ organization_id: organizationId, checklist_version_id: versionId, name: s.title, sort_order: index })))
    .select("id,sort_order")
    .order("sort_order", { ascending: true });
  if (groupError || !groups || groups.length !== preset.sections.length) {
    await rollback();
    return NextResponse.json({ error: groupError?.message || "Không tạo được nhóm tiêu chí." }, { status: 400 });
  }

  let order = 0;
  const itemRows = preset.sections.flatMap((s, sIndex) => s.items.map((content) => ({
    organization_id: organizationId,
    audit_type: AUDIT_TYPE,
    checklist_version_id: versionId,
    group_id: groups[sIndex].id,
    content,
    category: preset.sourceCode,
    // QTKT chỉ ghi nhận vào báo cáo (không có vòng đời lỗi gửi khoa), nên không bật tạo phát hiện.
    create_finding_on_partial: false,
    sort_order: order++,
  })));
  const { error: itemError } = await admin.from("hsba_checklist_items").insert(itemRows);
  if (itemError) {
    await rollback();
    return NextResponse.json({ error: itemError.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, existing: false, id: templateId, name: preset.name, version_id: versionId, group_count: groups.length, item_count: itemRows.length });
}
