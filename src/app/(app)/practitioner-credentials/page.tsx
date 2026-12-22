import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { redirect } from "next/navigation";
import { PhysicianLicenseClient } from "@/components/physician-license-client";
import { PractitionerCredentialsClient } from "@/components/practitioner-credentials-client";
import { hasPermission, requirePermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NavGroupBar } from "@/components/nav-group-bar";

const SELECT =
  "id,department_id,full_name,date_of_birth,gender,national_id,phone,email,license_type,license_number,license_issued_at,license_issued_by,professional_title,display_title,scope_of_practice,proposed_technique,registration_date,decision_no,decision_signed_at,decision_signed_by,decision_status,decision_file_path,decision_file_name,decision_verified_at,decision_verified_by,practice_status_note,license_expiry_date,notes,created_at,updated_at,practitioner_credential_documents(id,document_type,title,specialization,document_no,issued_at,issued_by,note)";

export default async function PractitionerCredentialsPage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string; registration?: string }> }) {
  // Bộ lọc từ thanh "Cần xử lý" (?filter=...): chỉ lọc danh sách hiển thị, ô chỉ số tổng giữ nguyên.
  const sp = await searchParams;
  const filterRaw = String(sp.filter || "");
  const initialSearch = String(sp.q || "").slice(0, 120);
  const { user } = await requireUserContext();
  const canViewCredentials = hasPermission(user, "practitioner_credentials.view");
  const canViewRegistration = hasPermission(user, "physician_license.view");
  if (!canViewCredentials && !canViewRegistration) redirect("/dashboard?forbidden=1");
  const canManage = canViewCredentials && hasPermission(user, "practitioner_credentials.manage");
  const canManageRegistration = canViewRegistration && hasPermission(user, "physician_license.manage");
  const FILTER_LABEL: Record<string, string> = { expiring: "Chứng chỉ hết hạn hoặc sắp hết hạn (60 ngày)", overdue: "Hồ sơ quá hạn đăng ký", soon: "Hồ sơ đến hạn đăng ký trong 7 ngày" };
  const filter = filterRaw === "expiring" && canViewCredentials ? filterRaw : (filterRaw === "overdue" || filterRaw === "soon") && canViewRegistration ? filterRaw : "";
  const attention = filter === "overdue" || filter === "soon" ? filter : undefined;
  const supabase = await createClient();

  // Hai quyền đọc độc lập: chỉ truy vấn dữ liệu cá nhân sau khi có quyền hồ sơ năng lực.
  const credentialsQuery = canViewCredentials ? (() => {
    requirePermission(user, "practitioner_credentials.view");
    return createAdminClient().from("practitioner_credentials").select(SELECT).eq("organization_id", user.organizationId).order("full_name");
  })() : Promise.resolve({ data: [] });
  // Giữ nguyên phạm vi khoa/phòng của quyền xem đăng ký, không mở rộng vì đã gộp UI.
  let registrationsQuery = supabase.from("physician_license_registrations")
    .select("id,department_id,physician_name,physician_code,role_type,case_type,effective_date,deadline,status,registered_at,notes,credential_id")
    .eq("organization_id", user.organizationId).order("deadline", { ascending: true }).order("id");
  if (!canManageRegistration) {
    registrationsQuery = user.primaryDepartmentId ? registrationsQuery.eq("department_id", user.primaryDepartmentId) : registrationsQuery.eq("department_id", "00000000-0000-0000-0000-000000000000");
  }
  async function loadRegistrations() {
    if (!canViewRegistration) return { data: [], error: null };
    const entries = [];
    for (let from = 0; ; from += 500) {
      const { data, error } = await registrationsQuery.range(from, from + 499);
      if (error) return { data: [], error };
      entries.push(...(data ?? []));
      if ((data?.length ?? 0) < 500) return { data: entries, error: null };
    }
  }
  // Tài khoản chỉ theo dõi đăng ký vẫn chỉ được tải danh mục ID và tên như trước, không đọc PII.
  const directoryClient = supabase;
  const [departmentsRes, credentialsRes, registrationsRes, directoryRes] = await Promise.all([
    supabase.from("departments").select("id,name").eq("organization_id", user.organizationId).eq("is_active", true).order("name"),
    credentialsQuery,
    loadRegistrations(),
    canViewRegistration && !canViewCredentials ? directoryClient.from("practitioner_credentials").select("id,full_name").eq("organization_id", user.organizationId).order("full_name") : Promise.resolve({ data: [] }),
  ]);
  const departments = (departmentsRes.data ?? []) as any[];
  const registrations = (registrationsRes.data ?? []) as any[];

  return (
    <div className="page-stack practice-management-page">
      <PageHeader
        title="Quản lý hành nghề"
        description="Theo dõi đăng ký, hồ sơ năng lực và phạm vi hành nghề của nhân viên y tế."
        icon="badge-check"
      />
      <NavGroupBar group="physician-license" active="/practitioner-credentials" ariaLabel="Luồng việc Quản lý hành nghề" emptyText="Không có hồ sơ hành nghề nào cần xử lý gấp." />
      {filter ? <div className="scope-note">Đang lọc: <strong>{FILTER_LABEL[filter]}</strong> · <Link className="table-link" href="/practitioner-credentials">Bỏ lọc</Link></div> : null}
      {registrationsRes.error ? <div className="alert error" role="alert">Chưa tải được dữ liệu đăng ký hành nghề. Vui lòng tải lại trang.</div> : null}
      {canViewCredentials ? (
        <PractitionerCredentialsClient key={`${filter}:${initialSearch}:${sp.registration || ""}`} expiringWithinDays={filter === "expiring" ? 60 : undefined} initialSearch={initialSearch} canViewTechniques={hasPermission(user, "technique_catalog.view")}
          departments={departments}
          initialCredentials={(credentialsRes.data ?? []) as any}
          canManage={canManage}
          registrationAccess={canViewRegistration && !registrationsRes.error ? { entries: registrations, canManage: canManageRegistration, attention, openAll: !!attention || sp.registration === "all" } : undefined}
        />
      ) : !registrationsRes.error ? (
        <PhysicianLicenseClient attention={attention} departments={departments} initialRegistrations={registrations} credentials={(directoryRes.data ?? []) as any} canManage={canManageRegistration} />
      ) : null}

    </div>
  );
}
