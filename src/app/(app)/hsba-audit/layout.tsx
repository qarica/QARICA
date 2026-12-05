import { requireUserContext, requirePermission } from "@/lib/auth";

export default async function HsbaAuditLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUserContext();
  requirePermission(user, "hsba_audit.view");
  return <>{children}</>;
}
