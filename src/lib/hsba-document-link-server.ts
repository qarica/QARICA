import type { createAdminClient } from "@/lib/supabase/admin";
import { DOCUMENT_TYPES_BY_AUDIT_TYPE } from "@/lib/hsba-document-link";
import type { InternalAuditType } from "@/lib/internal-audit-types";

type Admin = ReturnType<typeof createAdminClient>;

// Kiểm tra văn bản gắn vào bảng kiểm: cùng tổ chức, đang ban hành, đúng loại văn bản của loại kiểm.
export async function resolveLinkedDocument(admin: Admin, organizationId: string, auditType: InternalAuditType, documentId: string) {
  if (!DOCUMENT_TYPES_BY_AUDIT_TYPE[auditType].length) {
    return { error: "Loại kiểm này không gắn với văn bản trong Thư viện.", status: 400 as const };
  }
  const { data } = await admin
    .from("document_publications")
    .select("id,title,document_code,version_label,document_type,stage,request_type,retracted_at,organization_id")
    .eq("id", documentId)
    .maybeSingle();
  if (!data || data.organization_id !== organizationId) return { error: "Không tìm thấy văn bản trong Thư viện.", status: 404 as const };
  if (data.stage !== "PUBLISHED" || data.request_type !== "NEW" || data.retracted_at) return { error: "Văn bản chưa ban hành hoặc đã thu hồi.", status: 409 as const };
  if (!DOCUMENT_TYPES_BY_AUDIT_TYPE[auditType].includes(data.document_type)) return { error: "Loại văn bản không phù hợp với loại bảng kiểm này.", status: 409 as const };
  return { document: { id: data.id, title: data.title, document_code: data.document_code, version_label: data.version_label } };
}
