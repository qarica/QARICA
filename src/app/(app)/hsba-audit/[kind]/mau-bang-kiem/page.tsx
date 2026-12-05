import { notFound } from "next/navigation";
import { auditTypeFromKind } from "@/lib/hsba-audit-routes";
import { HsbaChecklistView } from "../../_views/checklist-view";

export default async function HsbaAuditKindChecklistPage({ params }: { params: Promise<{ kind: string }> }) {
  const type = auditTypeFromKind((await params).kind);
  if (!type) notFound();
  return <HsbaChecklistView type={type} />;
}
