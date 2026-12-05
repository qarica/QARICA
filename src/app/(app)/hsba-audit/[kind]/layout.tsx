import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { HsbaAuditWorkspaceNav } from "@/components/hsba-audit-workspace-nav";
import { auditTypeFromKind } from "@/lib/hsba-audit-routes";
import { INTERNAL_AUDIT_TYPE_LABEL } from "@/lib/internal-audit-types";

const DESCRIPTION = {
  HSBA: "Chấm chất lượng hồ sơ bệnh án theo bảng kiểm, gửi lỗi cho khoa và theo dõi khắc phục.",
  PHAC_DO_DIEU_TRI: "Giám sát tuân thủ phác đồ điều trị đã ban hành trong Thư viện văn bản; kết quả ghi nhận vào báo cáo.",
  QTKT_NOI_TRU: "Giám sát tuân thủ quy trình kỹ thuật đã ban hành trong Thư viện văn bản; kết quả ghi nhận vào báo cáo.",
} as const;

export default async function HsbaAuditKindLayout({ children, params }: { children: React.ReactNode; params: Promise<{ kind: string }> }) {
  const type = auditTypeFromKind((await params).kind);
  if (!type) notFound();
  return (
    <div className="page-stack hsba-audit-page">
      <PageHeader title={INTERNAL_AUDIT_TYPE_LABEL[type]} description={DESCRIPTION[type]} icon="list-checks" />
      <HsbaAuditWorkspaceNav auditType={type} />
      {children}
    </div>
  );
}
