import { NextResponse } from "next/server";
import { bytQtktRefs } from "@/lib/qtkt-criteria";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";
import type { ChecklistTemplateSummary, ChecklistVersionSummary } from "@/lib/hsba-checklist-template-types";
import { resolveLinkedDocument } from "@/lib/hsba-document-link-server";
import { rpcErrorMessage } from "@/lib/rpc-compat";
import { createAdminClient } from "@/lib/supabase/admin";

const CREATE_RPC = "qlcl_create_hsba_checklist_template_v1";

export async function GET(request: Request) {
  const auth = await requireApiPermission("hsba_audit.view");
  if (!auth.ok) return auth.response;
  const { organizationId, error: callerError } = await callerOrganizationId(auth.supabase, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const auditType = normalizeInternalAuditType(new URL(request.url).searchParams.get("audit_type"));

  const { data: templates, error: templatesError } = await auth.supabase
    .from("hsba_checklist_templates")
    .select("id,name,description,is_active,document_publication_id,linked_document_version_label")
    .eq("organization_id", organizationId)
    .eq("audit_type", auditType)
    .order("name");
  if (templatesError) return NextResponse.json({ error: templatesError.message }, { status: 400 });

  const templateIds = (templates ?? []).map((t) => t.id);
  const documentIds = Array.from(new Set((templates ?? []).map((t) => t.document_publication_id).filter((id): id is string => !!id)));
  const { data: documents } = documentIds.length
    ? await auth.supabase.from("document_publications").select("id,title,document_code,version_label").in("id", documentIds)
    : { data: [] as Array<{ id: string; title: string; document_code: string | null; version_label: string | null }> };
  const documentById = new Map((documents ?? []).map((d) => [d.id, d]));
  const [versionsRes, itemsRes] = await Promise.all([
    templateIds.length
      ? auth.supabase.from("hsba_checklist_versions").select("id,checklist_template_id,version_no,status,published_at").in("checklist_template_id", templateIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    templateIds.length ? auth.supabase.from("hsba_checklist_items").select("id,checklist_version_id,category").eq("is_active", true) : Promise.resolve({ data: [] as any[], error: null }),
  ]);
  if (versionsRes.error) return NextResponse.json({ error: versionsRes.error.message }, { status: 400 });

  const itemCountByVersion = new Map<string, number>();
  const categoriesByVersion = new Map<string, Array<string | null>>();
  for (const item of itemsRes.data ?? []) {
    if (!item.checklist_version_id) continue;
    itemCountByVersion.set(item.checklist_version_id, (itemCountByVersion.get(item.checklist_version_id) || 0) + 1);
    categoriesByVersion.set(item.checklist_version_id, [...(categoriesByVersion.get(item.checklist_version_id) || []), item.category ?? null]);
  }

  const versionsByTemplate = new Map<string, any[]>();
  for (const v of versionsRes.data ?? []) {
    const list = versionsByTemplate.get(v.checklist_template_id) || [];
    list.push(v);
    versionsByTemplate.set(v.checklist_template_id, list);
  }

  const toSummary = (v: any): ChecklistVersionSummary => ({
    id: v.id,
    version_no: v.version_no,
    status: v.status,
    published_at: v.published_at,
    item_count: itemCountByVersion.get(v.id) || 0,
    byt_refs: bytQtktRefs(categoriesByVersion.get(v.id) || []),
  });

  const result: ChecklistTemplateSummary[] = (templates ?? []).map((t) => {
    const versions = (versionsByTemplate.get(t.id) || []).sort((a, b) => b.version_no - a.version_no);
    const published = versions.find((v) => v.status === "PUBLISHED");
    const draft = versions.find((v) => v.status === "DRAFT");
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      is_active: t.is_active,
      document: t.document_publication_id ? documentById.get(t.document_publication_id) ?? null : null,
      // Văn bản trong Thư viện đã lên bản mới kể từ lần gắn/rà lại gần nhất: bảng kiểm cần được rà lại.
      document_review_needed: !!t.document_publication_id && !!t.linked_document_version_label && (documentById.get(t.document_publication_id)?.version_label ?? null) !== t.linked_document_version_label,
      published_version: published ? toSummary(published) : null,
      draft_version: draft ? toSummary(draft) : null,
    };
  });

  return NextResponse.json({ ok: true, templates: result });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission("hsba_audit.manage");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const auditType = normalizeInternalAuditType(body.audit_type);
  const name = String(body.name || "").trim();
  const description = body.description ? String(body.description).trim() || null : null;
  if (!name) return NextResponse.json({ error: "Tên mẫu bảng kiểm là bắt buộc." }, { status: 400 });

  const admin = createAdminClient();
  // Văn bản liên quan (tùy chọn) được kiểm tra TRƯỚC khi tạo mẫu để không để lại mẫu nửa vời.
  const documentId = body.document_publication_id ? String(body.document_publication_id).trim() : "";
  let linkedDocument: { id: string; title: string; document_code: string | null; version_label: string | null } | null = null;
  if (documentId) {
    const { organizationId } = await callerOrganizationId(admin, auth.user.id);
    if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });
    const linked = await resolveLinkedDocument(admin, organizationId, auditType, documentId);
    if ("error" in linked) return NextResponse.json({ error: linked.error }, { status: linked.status });
    linkedDocument = linked.document;
  }
  const { data: tx, error } = await admin.rpc(CREATE_RPC, {
    p_actor_user_id: auth.user.id,
    p_audit_type: auditType,
    p_name: name,
    p_description: description,
  });

  if (error) {
    const message = rpcErrorMessage(error, "Không tạo được mẫu bảng kiểm.");
    const status = /không hợp lệ.*tổ chức/i.test(message) ? 403 : /bắt buộc|không hợp lệ/i.test(message) ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }

  const result = tx && typeof tx === "object" ? (tx as Record<string, unknown>) : {};
  const id = typeof result.id === "string" ? result.id : null;
  const versionId = typeof result.version_id === "string" ? result.version_id : null;
  if (!id || !versionId) return NextResponse.json({ error: "Kết quả tạo mẫu bảng kiểm không hợp lệ." }, { status: 409 });

  if (linkedDocument) {
    const { error: linkError } = await admin.from("hsba_checklist_templates").update({ document_publication_id: linkedDocument.id, linked_document_version_label: linkedDocument.version_label }).eq("id", id);
    if (linkError) return NextResponse.json({ error: `Đã tạo mẫu nhưng chưa gắn được văn bản: ${linkError.message}` }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    template: {
      id,
      name,
      description,
      is_active: true,
      document: linkedDocument,
      document_review_needed: false,
      published_version: null,
      draft_version: { id: versionId, version_no: 1, status: "DRAFT", published_at: null, item_count: 0, byt_refs: [] },
    } satisfies ChecklistTemplateSummary,
  });
}
