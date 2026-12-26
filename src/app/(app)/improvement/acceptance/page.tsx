import { redirect } from "next/navigation";
import { ImprovementWorkspaceBar } from "@/components/improvement-workspace-bar";
import { PageHeader } from "@/components/page-header";
import { ResearchAcceptanceClient } from "@/components/research-acceptance-client";
import { hasAnyPermission, hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getWorkYear } from "@/lib/work-year";

// Nghiệm thu đề tài NCKH và sáng kiến cải tiến: Tổ QLCL quản lý đợt, phiếu kiểm tra sàng lọc, hội đồng, lịch báo cáo và bảng tổng hợp.
export default async function ResearchAcceptancePage({ searchParams }: { searchParams: Promise<{ round?: string }> }) {
  const { user } = await requireUserContext();
  if (!hasAnyPermission(user, ["projects.view", "projects.manage"])) redirect("/dashboard?forbidden=1");
  const year = await getWorkYear();
  const supabase = await createClient();
  const departments = await supabase.from("departments").select("id,name,short_name").eq("organization_id", user.organizationId).eq("is_active", true).order("name");
  const sp = await searchParams;
  return (
    <div className="page-stack">
      <PageHeader
        title="Nghiệm thu NCKH và sáng kiến cải tiến"
        description="Theo dõi hồ sơ đề tài NCKH và sáng kiến cải tiến, phiếu kiểm tra và sàng lọc của Tổ QLCL, phân bổ hội đồng, lịch báo cáo và bảng tổng hợp danh sách đủ điều kiện."
        icon="clipboard-check"
      />
      <ImprovementWorkspaceBar active="acceptance" year={year} />
      <ResearchAcceptanceClient departments={(departments.data ?? []) as any} canManage={hasPermission(user, "projects.manage")} workYear={year} initialRoundId={sp.round ?? ""} />
    </div>
  );
}
