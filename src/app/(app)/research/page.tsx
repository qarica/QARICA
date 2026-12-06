import { ResearchClient } from "@/components/research-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function ResearchPage() {
  const { user } = await requireUserContext();
  const supabase = await createClient();
  const departments = await supabase.from("departments").select("id,name").eq("organization_id", user.organizationId).eq("is_active", true).order("name");
  return <ResearchClient departments={(departments.data ?? []) as any} canManage={hasPermission(user, "research.manage")} />;
}
