import { hcmToday } from "@/lib/recurring-sync";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { DocumentPublicationsClient } from "@/components/document-publications-client";
import { hasPermission, requireUserContext, requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NavGroupBar } from "@/components/nav-group-bar";

export default async function DocumentPublicationsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  // Bộ lọc từ thanh "Cần xử lý" (?filter=...): chỉ lọc danh sách hiển thị, ô chỉ số tổng giữ nguyên.
  const filterRaw = String((await searchParams).filter || "");
  const FILTER_LABEL: Record<string, string> = { stage_overdue: "Văn bản đang xử lý quá hạn bước", review_overdue: "Văn bản quá hạn rà soát định kỳ" };
  const filter = FILTER_LABEL[filterRaw] ? filterRaw : "";
  const { user } = await requireUserContext();
  requirePermission(user, "document_publication.view");
  const canManage = hasPermission(user, "document_publication.manage");
  const supabase = await createClient();

  const [departmentsRes, documentsRes, staffRes, statsRes, publishedRes, activeRes] = await Promise.all([
    supabase.from("departments").select("id,name").eq("is_active", true).order("name"),
    supabase
      .from("document_publications")
      .select(
        "id,title,document_type,drafting_department_id,requested_by_name,reason,version_label,stage,stage_due_date,current_owner_label,document_code,effective_date,review_date,dissemination_type,file_name,created_at,request_type,target_document_id,retracted_at,created_by",
      )
      .order("created_at", { ascending: false })
      .limit(300),
    // "Tự đọc hiểu" xác nhận/theo dõi đã dời sang /procedure-trainings - chỉ
    // còn cần roster nhân sự ở đây để hiện tên người phát hành (staffNameById,
    // cột Lịch sử phiên bản), không còn tính phần bù chưa xác nhận tại trang này.
    supabase.from("profiles").select("user_id,full_name,email").eq("organization_id", user.organizationId).eq("is_active", true).order("full_name"),
    // "Thống kê toàn viện" phải đếm ĐỦ mọi văn bản, không chỉ 300 bản gần
    // nhất mà documentsRes giới hạn cho danh sách làm việc - truy vấn riêng,
    // chỉ lấy 2 cột nhẹ nên đếm được toàn bộ mà không tải lại nội dung đầy đủ.
    supabase.from("document_publications").select("drafting_department_id,document_type,stage,request_type,review_date").limit(20000),
    // Thư viện theo khoa phải có ĐỦ mọi văn bản đã phát hành: nếu chỉ lấy 300 bản gần nhất thì khoa có văn bản cũ (vd Khoa Dược) biến mất khỏi thư viện.
    supabase
      .from("document_publications")
      .select(
        "id,title,document_type,drafting_department_id,requested_by_name,reason,version_label,stage,stage_due_date,current_owner_label,document_code,effective_date,review_date,dissemination_type,file_name,created_at,request_type,target_document_id,retracted_at,created_by",
      )
      .eq("stage", "PUBLISHED")
      .order("created_at", { ascending: false })
      .limit(5000),
    // Yêu cầu đang xử lý không được ẩn chỉ vì có nhiều văn bản đã ban hành mới hơn.
    supabase.from("document_publications")
      .select("id,title,document_type,drafting_department_id,requested_by_name,reason,version_label,stage,stage_due_date,current_owner_label,document_code,effective_date,review_date,dissemination_type,file_name,created_at,request_type,target_document_id,retracted_at,created_by")
      .not("stage", "in", "(PUBLISHED,RETRACTED)")
      .order("stage_due_date", { ascending: true })
      .limit(5000),
  ]);
  const docById = new Map<string, unknown>();
  for (const d of [...(documentsRes.data ?? []), ...(publishedRes.data ?? []), ...(activeRes.data ?? [])] as Array<{ id: string }>) if (!docById.has(d.id)) docById.set(d.id, d);
  const mergedDocuments = [...docById.values()] as Array<{ created_at?: string | null }>;
  mergedDocuments.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));

  // KPI đầu trang phải đếm ĐỦ mọi văn bản (danh sách làm việc chỉ tải 300 bản gần nhất) - cùng định nghĩa với client.
  const today = hcmToday();
  const allRows = (statsRes.data ?? []) as Array<{ stage?: string | null; request_type?: string | null; review_date?: string | null }>;
  const published = allRows.filter((d) => d.stage === "PUBLISHED" && d.request_type === "NEW");
  const kpiBase = {
    total: allRows.length,
    inProgress: allRows.filter((d) => d.stage !== "PUBLISHED" && d.stage !== "RETRACTED").length,
    published: published.length,
    needsReview: published.filter((d) => d.review_date && d.review_date.slice(0, 10) < today).length,
  };

  return (
    <div className="page-stack document-publications-page">
      <PageHeader
        title="Kiểm soát tài liệu"
        description="Theo dõi vòng đời văn bản từ đề nghị, soạn thảo, góp ý, rà soát, phê duyệt đến phát hành chính thức."
        icon="file-text"
      />
      <NavGroupBar group="document-publications" active="/document-publications" ariaLabel="Luồng việc Quản lý văn bản" emptyText="Không có văn bản hay đào tạo nào cần xử lý gấp." />
      {filter ? <div className="scope-note">Đang lọc: <strong>{FILTER_LABEL[filter]}</strong> · <Link className="table-link" href="/document-publications">Bỏ lọc</Link></div> : null}
      <DocumentPublicationsClient attention={(filter || undefined) as "stage_overdue" | "review_overdue" | undefined}
        departments={(departmentsRes.data ?? []) as any}
        initialDocuments={mergedDocuments as any}
        staffRoster={((staffRes.data ?? []) as any[]).map((p) => ({ id: p.user_id, name: p.full_name || p.email || p.user_id }))}
        initialStatsRows={(statsRes.data ?? []) as any}
        kpiBase={kpiBase}
        canManage={canManage}
        currentUserId={user.id}
      />
    </div>
  );
}
