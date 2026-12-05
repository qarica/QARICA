import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { resolveLinkedDocument } from "@/lib/hsba-document-link-server";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiPermission("hsba_audit.manage");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const { data: template } = await admin.from("hsba_checklist_templates").select("id,organization_id,name,description,is_active,audit_type,document_publication_id,linked_document_version_label").eq("id", id).maybeSingle();
  if (!template || template.organization_id !== organizationId) return NextResponse.json({ error: "Không tìm thấy mẫu bảng kiểm." }, { status: 404 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (Object.prototype.hasOwnProperty.call(body, "name")) {
    const name = String(body.name || "").trim();
    if (!name) return NextResponse.json({ error: "Tên mẫu bảng kiểm không được để trống." }, { status: 400 });
    patch.name = name;
  }
  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    patch.description = String(body.description || "").trim() || null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "is_active")) {
    patch.is_active = body.is_active === true;
  }

  if (Object.prototype.hasOwnProperty.call(body, "document_publication_id")) {
    const documentId = body.document_publication_id ? String(body.document_publication_id).trim() : "";
    if (!documentId) {
      patch.document_publication_id = null;
      patch.linked_document_version_label = null;
    } else {
      const linked = await resolveLinkedDocument(admin, organizationId, normalizeInternalAuditType(template.audit_type), documentId);
      if ("error" in linked) return NextResponse.json({ error: linked.error }, { status: linked.status });
      patch.document_publication_id = linked.document.id;
      patch.linked_document_version_label = linked.document.version_label;
    }
  }
  // "Đã rà, giữ nguyên": ghi nhận đã rà lại bảng kiểm với bản hiện tại của văn bản trong Thư viện.
  if (body.ack_document_version === true) {
    if (!template.document_publication_id) return NextResponse.json({ error: "Bảng kiểm chưa gắn với văn bản nào." }, { status: 409 });
    const { data: doc } = await admin.from("document_publications").select("version_label").eq("id", template.document_publication_id).maybeSingle();
    patch.linked_document_version_label = doc?.version_label ?? null;
  }

  const { error } = await admin.from("hsba_checklist_templates").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Nhất quán với 3 RPC tạo/nhân bản/phát hành cùng nhóm template - đều đã
  // ghi audit_logs, riêng PATCH đổi tên/ngừng dùng lại bỏ sót.
  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_user_id: auth.user.id,
    table_name: "hsba_checklist_templates",
    row_id: id,
    action_type: "HSBA_CHECKLIST_TEMPLATE_UPDATE",
    old_value: { name: template.name, description: template.description, is_active: template.is_active, document_publication_id: template.document_publication_id, linked_document_version_label: template.linked_document_version_label },
    new_value: patch,
    request_meta: { source: "qlcl-ui" },
  });
  if (auditError) return NextResponse.json({ error: `Đã lưu nhưng không ghi được audit trail: ${auditError.message}` }, { status: 500 });

  return NextResponse.json({ ok: true });
}
