import { PageHeader } from "@/components/page-header";
import { requirePermission, requireUserContext } from "@/lib/auth";

export default async function BhytReviewLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUserContext();
  requirePermission(user, "bhyt_review.view");
  return (
    <div className="page-stack bhyt-review">
      <PageHeader
        title="Quản lý thanh toán BHYT"
        description="Nhập file xuất từ HIS để đối chiếu giá, chẩn đoán - chỉ định và phạm vi kỹ thuật; theo dõi giải trình, điều chỉnh và xuất toán."
        icon="search-check"
      />
      {children}
    </div>
  );
}
