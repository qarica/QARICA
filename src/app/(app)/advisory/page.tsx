import { AdvisoryClient } from "@/components/advisory-client";
import { hasPermission, requireUserContext } from "@/lib/auth";

export default async function AdvisoryPage() {
  const { user } = await requireUserContext();
  return <AdvisoryClient canManage={hasPermission(user, "advisory.manage")} />;
}
