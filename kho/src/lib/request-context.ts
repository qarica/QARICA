import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrganizationInfo, UserContext } from "@/lib/types";

export type RequestContext = { user: UserContext; organization: OrganizationInfo | null };

function fail(label: string, error: { message: string } | null | undefined): never {
  throw new Error(`[RequestContext:${label}] ${error?.message || "Không tải được dữ liệu."}`);
}

// Ngữ cảnh người dùng của Kho độc lập: hồ sơ, vai trò, quyền (vai trò + ngoại lệ theo người). Không có khoa/phòng, phạm vi.
export async function loadRequestContext(supabase: SupabaseClient, userId: string, authEmail: string | null = null): Promise<RequestContext> {
  const [profileRes, rolesRes, overridesRes] = await Promise.all([
    supabase.from("profiles").select("user_id,email,full_name,organization_id").eq("user_id", userId).maybeSingle(),
    supabase.from("user_roles").select("role_id,roles(code)").eq("user_id", userId),
    supabase.from("user_permissions").select("is_allowed,permissions(code)").eq("user_id", userId),
  ]);
  if (profileRes.error) fail("profile", profileRes.error);
  if (rolesRes.error) fail("roles", rolesRes.error);
  if (overridesRes.error) fail("permission-overrides", overridesRes.error);
  const profile = profileRes.data as any;
  if (!profile) throw new Error("[RequestContext:profile] Tài khoản chưa có hồ sơ người dùng.");
  const userRoles = (rolesRes.data ?? []) as any[];
  const roleIds = userRoles.map((r) => r.role_id).filter(Boolean);
  const [rpRes, orgRes] = await Promise.all([
    roleIds.length ? supabase.from("role_permissions").select("permissions(code)").in("role_id", roleIds) : Promise.resolve({ data: [] as any[], error: null }),
    profile.organization_id ? supabase.from("organizations").select("id,name,short_name").eq("id", profile.organization_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  if ((rpRes as any).error) fail("role-permissions", (rpRes as any).error);
  if ((orgRes as any).error) fail("organization", (orgRes as any).error);
  const granted = new Set<string>(((rpRes as any).data ?? []).map((r: any) => r.permissions?.code).filter(Boolean));
  for (const o of (overridesRes.data ?? []) as any[]) {
    const code = o.permissions?.code;
    if (!code) continue;
    if (o.is_allowed) granted.add(code); else granted.delete(code);
  }
  return {
    user: {
      id: userId,
      email: profile.email ?? authEmail,
      fullName: profile.full_name ?? null,
      roleCodes: userRoles.map((r) => r.roles?.code).filter(Boolean),
      permissions: [...granted],
      organizationId: profile.organization_id ?? null,
    },
    organization: ((orgRes as any).data as OrganizationInfo | null) ?? null,
  };
}
