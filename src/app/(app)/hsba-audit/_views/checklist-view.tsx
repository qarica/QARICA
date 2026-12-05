import { HsbaChecklistClient } from "@/components/hsba-checklist-client";
import type { InternalAuditType } from "@/lib/internal-audit-types";
import { hasPermission, requireUserContext } from "@/lib/auth";

export async function HsbaChecklistView({ type }: { type: InternalAuditType }) {
  const { user } = await requireUserContext();
  return <HsbaChecklistClient auditType={type} canManage={hasPermission(user, "hsba_audit.manage")} />;
}
