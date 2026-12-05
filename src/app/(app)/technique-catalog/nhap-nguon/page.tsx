import { TechniqueSourceImportClient } from "@/components/technique-sources-client";
import { hasPermission, requireUserContext } from "@/lib/auth";

export default async function TechniqueSourceImportPage() {
  const { user } = await requireUserContext();
  return <TechniqueSourceImportClient canManage={hasPermission(user, "technique_catalog.manage")} canReference={hasPermission(user, "technique_reference.manage")} />;
}
