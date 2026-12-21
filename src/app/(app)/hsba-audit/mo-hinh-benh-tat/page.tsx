import { hasPermission, requireUserContext } from "@/lib/auth";
import { HsbaMorbidityClient } from "@/components/hsba-morbidity-client";

export default async function Page() {
  const {user}=await requireUserContext();
  return <HsbaMorbidityClient canManage={hasPermission(user,"hsba_audit.manage")}/>;
}
