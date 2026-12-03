import { cache } from "react";
import { redirect } from "next/navigation";
import { loadRequestContext } from "@/lib/request-context";
import { createClient } from "@/lib/supabase/server";
import type { UserContext } from "@/lib/types";

export const requireUserContext = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) redirect("/login");
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  const email = typeof (data?.claims as { email?: unknown } | undefined)?.email === "string" ? (data!.claims as { email: string }).email : null;
  if (!userId) redirect("/login");
  return loadRequestContext(supabase, userId, email);
});

export function hasPermission(user: UserContext, code: string) {
  return user.permissions.includes(code);
}
export function requirePermission(user: UserContext, code: string) {
  if (!hasPermission(user, code)) redirect("/login?forbidden=1");
}
