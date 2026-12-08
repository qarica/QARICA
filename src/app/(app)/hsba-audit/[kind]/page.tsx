import { notFound } from "next/navigation";
import { auditTypeFromKind } from "@/lib/hsba-audit-routes";
import { HsbaAuditOverviewView } from "../_views/overview-view";

export default async function HsbaAuditKindOverviewPage({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ attention?: string }> }) {
  const type = auditTypeFromKind((await params).kind);
  if (!type) notFound();
  return <HsbaAuditOverviewView type={type} searchParams={searchParams} />;
}
