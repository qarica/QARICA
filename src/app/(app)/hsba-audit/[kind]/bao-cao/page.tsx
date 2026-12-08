import { notFound } from "next/navigation";
import { auditTypeFromKind } from "@/lib/hsba-audit-routes";
import { HsbaReportView } from "../../_views/report-view";

export default async function HsbaAuditKindReportPage({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ preset?: string; from?: string; to?: string; period?: string }> }) {
  const type = auditTypeFromKind((await params).kind);
  if (!type) notFound();
  return <HsbaReportView type={type} searchParams={searchParams} />;
}
