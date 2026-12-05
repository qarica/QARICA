import { TechniqueCatalogClient } from "@/components/technique-catalog-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function TechniqueCatalogPage() {
  const { user } = await requireUserContext();
  const supabase = await createClient();
  const org = user.organizationId;
  const count = (q: any) => q.then((r: any) => r.count ?? 0);
  const [departments, total, converted, pending, groups] = await Promise.all([
    supabase.from("departments").select("id,name").eq("organization_id", org).eq("is_active", true).order("name"),
    count(supabase.from("technique_catalog_items").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("is_active", true)),
    count(supabase.from("technique_catalog_items").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("is_active", true).eq("tt23_status", "CONVERTED")),
    count(supabase.from("technique_department_approvals").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("status", "PROPOSED")),
    supabase.from("technique_catalog_items").select("group_name").eq("organization_id", org).not("group_name", "is", null).limit(5000),
  ]);
  const groupNames = Array.from(new Set(((groups.data ?? []) as any[]).map((g) => String(g.group_name)))).sort((a, b) => a.localeCompare(b, "vi"));
  return (
    <TechniqueCatalogClient
      departments={(departments.data ?? []) as any}
      groups={groupNames}
      canManage={hasPermission(user, "technique_catalog.manage")}
      kpi={{ total, converted, pending }}
    />
  );
}
