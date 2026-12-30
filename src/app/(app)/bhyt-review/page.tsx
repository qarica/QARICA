import { BhytReviewClient } from "@/components/bhyt-review-client";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function BhytReviewPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; tech?: string; addRule?: string; addName?: string }> }) {
  const sp = await searchParams;
  const { user } = await requireUserContext();
  const supabase = await createClient();
  const departments = await supabase.from("departments").select("id,name").eq("organization_id", user.organizationId).eq("is_active", true).order("name");
  return <BhytReviewClient departments={(departments.data ?? []) as any} canManage={hasPermission(user, "bhyt_review.manage")} canRespond={hasPermission(user, "bhyt_review.respond")} initialTab={sp.tab === "guidelines" || sp.tab === "rules" || sp.tab === "topics" || sp.tab === "lookup" || sp.tab === "config" || sp.tab === "report" ? sp.tab : undefined} initialQuery={typeof sp.q === "string" ? sp.q.slice(0, 200) : undefined} initialTech={typeof sp.tech === "string" && sp.tech ? sp.tech.slice(0, 40) : undefined} initialAddRule={typeof sp.addRule === "string" && sp.addRule ? { code: sp.addRule.slice(0, 60), name: typeof sp.addName === "string" ? sp.addName.slice(0, 200) : "" } : undefined} />;
}
