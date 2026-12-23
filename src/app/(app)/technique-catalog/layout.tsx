import "./dvkt-lookup.css";
import { PageHeader } from "@/components/page-header";
import { TechniqueTabs } from "@/components/technique-tabs";
import { hasPermission, requirePermission, requireUserContext } from "@/lib/auth";

export default async function TechniqueCatalogLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUserContext();
  requirePermission(user, "technique_catalog.view");
  return (
    <div className="page-stack technique-catalog">
      <PageHeader
        title="Danh mục kỹ thuật"
        description="Danh mục kỹ thuật chuyên môn của bệnh viện: phê duyệt thực hiện theo khoa, chuẩn hóa theo Thông tư 23 và phân quyền kỹ thuật cho bác sĩ."
        icon="list-checks"
      />
      <TechniqueTabs canManage={hasPermission(user, "technique_catalog.manage")} />
      {children}
    </div>
  );
}
