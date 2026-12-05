import { TechniqueTt23Client } from "@/components/technique-catalog-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function TechniqueTt23Page() {
  const { user } = await requireUserContext();
  // Hàm tổng hợp chỉ cấp cho service_role; quyền xem đã được kiểm ở layout (technique_catalog.view), dữ liệu lọc theo tổ chức của người dùng.
  const admin = createAdminClient();
  const { data } = await admin.rpc("qlcl_technique_tt23_progress_v1", { p_organization_id: user.organizationId });
  return <TechniqueTt23Client progress={(data ?? []) as any} canManage={hasPermission(user, "technique_catalog.manage")} />;
}
