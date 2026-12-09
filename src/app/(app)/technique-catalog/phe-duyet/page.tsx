import { TechniqueApprovalsClient } from "@/components/technique-catalog-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function TechniqueApprovalsPage() {
  const { user } = await requireUserContext();
  const supabase = await createClient();
  const departments = await supabase.from("departments").select("id,name,code,short_name").eq("organization_id", user.organizationId).eq("is_active", true).order("name");
  return <TechniqueApprovalsClient departments={(departments.data ?? []) as any} canManage={hasPermission(user, "technique_catalog.manage")} />;
}
