import { PageHeader } from "@/components/page-header";
import { IndicatorAutoClient } from "@/components/indicator-auto-client";
import { hasPermission, requirePermission, requireUserContext } from "@/lib/auth";

export default async function IndicatorAutoPage() {
  const { user } = await requireUserContext();
  requirePermission(user, "indicators.view");
  return (
    <div className="page-stack indicator-auto">
      <PageHeader
        title="Chỉ số tự tính từ dữ liệu QARICA"
        description="Gắn chỉ số với dữ liệu đã có trong hệ thống (kiểm tra HSBA, rà soát BHYT, hồ sơ hành nghề). Giá trị tự tính chỉ lưu nháp; người thu thập vẫn gửi và người có quyền vẫn xác minh."
        icon="chart-no-axes-column-increasing"
      />
      <IndicatorAutoClient canManage={hasPermission(user, "indicators.manage")} canEnter={hasPermission(user, "indicators.enter")} />
    </div>
  );
}
