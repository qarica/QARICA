import { TechniquePrivilegesClient } from "@/components/technique-catalog-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function TechniquePrivilegesPage({ searchParams }: { searchParams: Promise<{ credential?: string }> }) {
  const initialCredentialId = String((await searchParams).credential || "");
  const { user } = await requireUserContext();
  const supabase = await createClient();
  const [credentials, departments] = await Promise.all([
    supabase.from("practitioner_credentials").select("id,full_name,department_id,professional_title,practice_profession,practice_specialties").eq("organization_id", user.organizationId).order("full_name").limit(2000),
    supabase.from("departments").select("id,name").eq("organization_id", user.organizationId).eq("is_active", true).order("name"),
  ]);
  return <TechniquePrivilegesClient initialCredentialId={initialCredentialId} credentials={(credentials.data ?? []) as any} departments={(departments.data ?? []) as any} canManage={hasPermission(user, "technique_catalog.manage")} />;
}
