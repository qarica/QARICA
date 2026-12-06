import { PageHeader } from "@/components/page-header";
import { requirePermission, requireUserContext } from "@/lib/auth";

export default async function ClinicalMeetingsLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUserContext();
  requirePermission(user, "clinical_meeting.view");
  return (
    <div className="page-stack clinical-meetings">
      <PageHeader
        title="Sinh hoạt chuyên môn"
        description="Bình bệnh án, bình đơn thuốc, kiểm thảo tử vong, hội chẩn liên khoa: lập lịch, ghi biên bản, kết luận và theo dõi việc rút kinh nghiệm."
        icon="clipboard-check"
      />
      {children}
    </div>
  );
}
