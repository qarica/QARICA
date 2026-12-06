import { PageHeader } from "@/components/page-header";
import { requirePermission, requireUserContext } from "@/lib/auth";

export default async function AdvisoryLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUserContext();
  requirePermission(user, "advisory.view");
  return (
    <div className="page-stack advisory">
      <PageHeader title="Kiến nghị tham mưu" description="Sổ kiến nghị của Phòng QLCL với lãnh đạo: nội dung, hạn phản hồi, kết quả phản hồi và việc đã thực hiện." icon="send" />
      {children}
    </div>
  );
}
