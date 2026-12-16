import { PageHeader } from "@/components/page-header";
import { EmrTimelineMilestonesClient } from "@/components/emr-timeline-milestones-client";
import { TQM_CHART_CSS } from "@/lib/tqm-chart-css";
import { hasPermission, requirePermission, requireUserContext } from "@/lib/auth";
import { getWorkYear } from "@/lib/work-year";

export default async function EmrTimelinePage() {
  const { user } = await requireUserContext();
  requirePermission(user, "emr.view");
  const canManage = hasPermission(user, "emr.manage");
  const year = await getWorkYear();

  return (
    <div className="page-stack">
      <style>{TQM_CHART_CSS}</style>
      <PageHeader eyebrow="TRIỂN KHAI EMR" title="Lộ trình & sơ đồ tiến độ" description="Khai báo đầu việc lớn và đầu việc con cho dự án." icon="chart-spline" />
      <EmrTimelineMilestonesClient canManage={canManage} year={year} />
    </div>
  );
}
