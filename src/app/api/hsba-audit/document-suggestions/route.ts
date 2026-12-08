import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { DOCUMENT_TYPES_BY_AUDIT_TYPE, documentRelevance } from "@/lib/hsba-document-link";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";
import { createAdminClient } from "@/lib/supabase/admin";

// Gợi ý văn bản đã ban hành trong Thư viện để gắn với bảng kiểm Phác đồ / QTKT. Chỉ đọc.
export async function GET(request: Request) {
  const auth = await requireApiPermission("hsba_audit.view");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const auditType = normalizeInternalAuditType(searchParams.get("audit_type"));
  const docTypes = DOCUMENT_TYPES_BY_AUDIT_TYPE[auditType];
  if (!docTypes.length) return NextResponse.json({ ok: true, documents: [] });
  const q = String(searchParams.get("q") || "").trim().slice(0, 200);

  const { data, error } = await admin
    .from("document_publications")
    .select("id,title,document_code,document_type,version_label,effective_date")
    .eq("organization_id", organizationId)
    .eq("stage", "PUBLISHED")
    .eq("request_type", "NEW")
    .is("retracted_at", null)
    .in("document_type", [...docTypes])
    .order("title")
    .limit(1000);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const docs = (data ?? []) as Array<{ id: string; title: string; document_code: string | null; document_type: string; version_label: string | null; effective_date: string | null }>;
  const ids = docs.map((d) => d.id);
  const { data: linked } = ids.length
    ? await admin.from("hsba_checklist_templates").select("id,document_publication_id").eq("organization_id", organizationId).eq("audit_type", auditType).eq("is_active", true).in("document_publication_id", ids)
    : { data: [] as Array<{ id: string; document_publication_id: string }> };
  const countByDoc = new Map<string, number>();
  for (const row of linked ?? []) countByDoc.set(row.document_publication_id, (countByDoc.get(row.document_publication_id) || 0) + 1);

  const ranked = docs
    .map((d) => ({ ...d, template_count: countByDoc.get(d.id) || 0, score: q ? documentRelevance(q, d.title, d.document_code) : 0 }))
    .filter((d) => !q || d.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "vi"))
    .slice(0, 20)
    .map((d) => ({ id: d.id, title: d.title, document_code: d.document_code, document_type: d.document_type, version_label: d.version_label, effective_date: d.effective_date, template_count: d.template_count }));
  return NextResponse.json({ ok: true, documents: ranked });
}
