import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

async function authenticatedApiUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { ok: false as const, response: NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 }) };
  return { ok: true as const, user, supabase };
}

export async function requireApiPermission(permission: string) {
  const auth = await authenticatedApiUser();
  if (!auth.ok) return auth;
  const { data: allowed, error } = await auth.supabase.rpc("has_permission", { p_permission_code: permission });
  if (error) return { ok: false as const, response: NextResponse.json({ error: "Không kiểm tra được quyền truy cập." }, { status: 500 }) };
  if (!allowed) return { ok: false as const, response: NextResponse.json({ error: "Bạn không có quyền thực hiện thao tác này." }, { status: 403 }) };
  return auth;
}

export async function callerOrganizationId(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("profiles").select("organization_id").eq("user_id", userId).maybeSingle();
  return { organizationId: data?.organization_id ?? null, error };
}
