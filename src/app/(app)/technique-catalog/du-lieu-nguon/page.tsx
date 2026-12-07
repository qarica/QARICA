import Link from "next/link";
import { TechniqueTt23Client } from "@/components/technique-catalog-client";
import { TechniqueCompareClient, TechniqueSourceImportClient } from "@/components/technique-sources-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const STEPS = [
  { key: "chuan-hoa", label: "Chuẩn hóa TT23", admin: false },
  { key: "doi-chieu", label: "Đối chiếu nguồn", admin: true },
  { key: "nhap", label: "Nhập dữ liệu nguồn", admin: true },
] as const;

export default async function TechniqueSourceDataPage({ searchParams }: { searchParams?: Promise<{ step?: string }> }) {
  const { user } = await requireUserContext();
  const canManage = hasPermission(user, "technique_catalog.manage");
  const steps = STEPS.filter((s) => canManage || !s.admin);
  const requested = (await searchParams)?.step;
  const step = steps.find((s) => s.key === requested)?.key ?? steps[0].key;

  let body: React.ReactNode;
  if (step === "doi-chieu") {
    body = <TechniqueCompareClient />;
  } else if (step === "nhap") {
    body = <TechniqueSourceImportClient canManage={canManage} canReference={hasPermission(user, "technique_reference.manage")} />;
  } else {
    // Hàm tổng hợp chỉ cấp cho service_role; quyền xem đã được kiểm ở layout (technique_catalog.view), dữ liệu lọc theo tổ chức.
    const admin = createAdminClient();
    const { data } = await admin.rpc("qlcl_technique_tt23_progress_v1", { p_organization_id: user.organizationId });
    body = <TechniqueTt23Client progress={(data ?? []) as any} canManage={canManage} />;
  }

  return (
    <div className="page-stack">
      <nav className="module-tabs" aria-label="Các bước dữ liệu nguồn & chuẩn hóa">
        {steps.map((s) => (
          <Link key={s.key} href={`/technique-catalog/du-lieu-nguon?step=${s.key}`} className={s.key === step ? "active" : ""}>{s.label}</Link>
        ))}
      </nav>
      {body}
    </div>
  );
}
