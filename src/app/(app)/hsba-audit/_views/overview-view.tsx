import type { HsbaTodayData } from "@/components/hsba-today-panel";
import type { RecordTemplateOption } from "@/components/hsba-record-audit-client";
import { HsbaAuditOverviewClient } from "@/components/hsba-audit-overview-client";
import { normalizeInternalAuditType, type InternalAuditType } from "@/lib/internal-audit-types";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bytQtktRefs } from "@/lib/qtkt-criteria";

export async function HsbaAuditOverviewView({ type, searchParams }: { type: InternalAuditType; searchParams: Promise<{ attention?: string }> }) {
  const { user } = await requireUserContext();
  const canManage = hasPermission(user, "hsba_audit.manage");
  const { attention: rawAttention } = await searchParams;
  const attention = ["open", "sent", "disputed", "confirm"].includes(String(rawAttention)) ? (rawAttention as "open" | "sent" | "disputed" | "confirm") : undefined;
  const auditType = type;
  const supabase = await createClient();

  const monthStart = `${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()).slice(0, 7)}-01T00:00:00+07:00`;
  const [departmentsRes, templatesRes, findingsRes, recentRes, monthRes, openAllRes] = await Promise.all([
    supabase.from("departments").select("id,name").eq("is_active", true).order("name"),
    supabase
      .from("hsba_checklist_templates")
      .select("id,name,audit_type,document_publication_id,linked_document_version_label,hsba_checklist_versions(id,status,version_no)")
      .eq("organization_id", user.organizationId)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("hsba_audit_findings")
      .select(
        "id,audit_id,department_id,owner_user_id,description,status,sent_at,department_response,department_responded_at,head_decision,head_decided_at,resolved_at,created_at,recurrence_count",
      )
      .eq("organization_id", user.organizationId)
      .eq("audit_type", auditType)
      .neq("status", "RESOLVED")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("hsba_audits")
      .select("id,record_reference,department_id,audit_type,overall_result,audited_at")
      .eq("organization_id", user.organizationId)
      .eq("audit_type", auditType)
      .order("audited_at", { ascending: false })
      .limit(60),
    supabase
      .from("hsba_audits")
      .select("record_reference,overall_result")
      .eq("organization_id", user.organizationId)
      .eq("audit_type", auditType)
      .gte("audited_at", monthStart)
      .limit(2000),
    supabase
      .from("hsba_audit_findings")
      .select("id,department_id,owner_user_id,recurrence_count")
      .eq("organization_id", user.organizationId)
      .eq("audit_type", auditType)
      .neq("status", "RESOLVED")
      .limit(1000),
  ]);

  // Menu của từng loại chỉ dùng mẫu bảng kiểm đã phát hành của đúng loại đó (xem HsbaRecordAuditClient).
  const documentIds = Array.from(new Set(((templatesRes.data ?? []) as any[]).map((t) => t.document_publication_id).filter(Boolean)));
  const documentsRes = documentIds.length ? await supabase.from("document_publications").select("id,title,document_code,version_label").in("id", documentIds) : { data: [] as any[] };
  const documentById = new Map(((documentsRes.data ?? []) as any[]).map((d) => [d.id, d]));
  // Mẫu xây từ QTKT Bộ Y tế: phiên bản đã phát hành có tiêu chí ghi căn cứ "QĐ … · QT …" (gắn dấu ở ô chọn bảng kiểm).
  const publishedIds = ((templatesRes.data ?? []) as any[]).map((t) => (t.hsba_checklist_versions ?? []).find((v: any) => v.status === "PUBLISHED")?.id).filter(Boolean);
  const bytRes = publishedIds.length ? await supabase.from("hsba_checklist_items").select("checklist_version_id,category").in("checklist_version_id", publishedIds).eq("is_active", true).like("category", "QĐ %") : { data: [] as any[] };
  const bytVersionIds = new Set(((bytRes.data ?? []) as any[]).filter((r) => bytQtktRefs([r.category]).length).map((r) => r.checklist_version_id));
  const templates: RecordTemplateOption[] = ((templatesRes.data ?? []) as any[])
    .map((t) => {
      const published = (t.hsba_checklist_versions ?? []).find((v: any) => v.status === "PUBLISHED");
      if (!published) return null;
      const doc = t.document_publication_id ? documentById.get(t.document_publication_id) : null;
      return {
        id: t.id,
        name: t.name,
        versionId: published.id,
        versionNo: published.version_no,
        auditType: normalizeInternalAuditType(t.audit_type),
        document: doc ? { id: doc.id, title: doc.title, document_code: doc.document_code } : null,
        documentReviewNeeded: !!doc && !!t.linked_document_version_label && (doc.version_label ?? null) !== t.linked_document_version_label,
        fromByt: bytVersionIds.has(published.id),
      } as RecordTemplateOption;
    })
    .filter((t): t is RecordTemplateOption => t !== null);

  // Màn "Hôm nay": việc cần làm + số liệu tháng + hồ sơ vừa kiểm (một nguồn: hsba_audits / hsba_audit_findings).
  const departmentNameById = new Map(((departmentsRes.data ?? []) as any[]).map((d) => [d.id, d.name]));
  const monthRows = (monthRes.data ?? []) as any[];
  const openFindings = (openAllRes.data ?? []) as any[];
  const findingsByDepartment = new Map<string, number>();
  for (const f of openFindings) findingsByDepartment.set(f.department_id, (findingsByDepartment.get(f.department_id) || 0) + 1);
  const todayData: HsbaTodayData = {
    monthAudits: monthRows.length,
    monthRecords: new Set(monthRows.map((r) => r.record_reference)).size,
    monthPassRate: monthRows.length ? Math.round((monthRows.filter((r) => r.overall_result === "PASS").length / monthRows.length) * 100) : null,
    myFindings: openFindings.filter((f) => f.owner_user_id === user.id).length,
    openFindings: openFindings.length,
    recurringFindings: openFindings.filter((f) => (f.recurrence_count || 1) > 1).length,
    reviewNeeded: templates.filter((t) => t.auditType === auditType && t.documentReviewNeeded).map((t) => ({ id: t.id, name: t.name, auditType: t.auditType })),
    topDepartments: Array.from(findingsByDepartment.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, count]) => ({ name: String(departmentNameById.get(id) || "-"), count })),
    recent: ((recentRes.data ?? []) as any[]).slice(0, 8).map((a) => ({ id: a.id, recordReference: a.record_reference, departmentName: String(departmentNameById.get(a.department_id) || "-"), auditType: normalizeInternalAuditType(a.audit_type), overallResult: a.overall_result, auditedAt: a.audited_at })),
  };

  // "Nhân viên phụ trách" trong dropdown chỉ liệt kê nhân sự ĐANG hoạt động
  // của đúng khoa (xem department-staff/route.ts) - nếu người đã gán trước đó
  // đã ngưng hoạt động hoặc đổi khoa/phòng, dropdown sẽ không có option khớp
  // giá trị owner_user_id hiện tại, hiện ra như "chưa gán" dù DB vẫn lưu đúng.
  // Resolve tên người đã gán KHÔNG lọc is_active để client luôn hiện đúng,
  // tương tự quy ước "groupOptions" đã dùng cho Nhóm gáy (luôn giữ giá trị
  // hiện tại trong danh sách dù không còn đạt điều kiện chọn mới).
  const ownerIds = Array.from(new Set(((findingsRes.data ?? []) as any[]).map((f) => f.owner_user_id).filter(Boolean)));
  const ownersRes = ownerIds.length ? await supabase.from("profiles").select("user_id,full_name,email").in("user_id", ownerIds) : { data: [] as any[] };
  const ownerName = new Map((ownersRes.data ?? []).map((p: any) => [p.user_id, p.full_name || p.email || p.user_id]));
  const findingsWithOwnerName = ((findingsRes.data ?? []) as any[]).map((f) => ({ ...f, owner_name: f.owner_user_id ? ownerName.get(f.owner_user_id) || null : null }));

  return (
    <HsbaAuditOverviewClient
      attention={attention}
      auditType={auditType}
      departments={(departmentsRes.data ?? []) as any}
      templates={templates}
      initialFindings={findingsWithOwnerName as any}
      canManage={canManage}
      today={todayData}
    />
  );
}
