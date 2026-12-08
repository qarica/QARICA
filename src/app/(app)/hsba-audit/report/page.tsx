import { redirect } from "next/navigation";
import { hsbaAuditHref } from "@/lib/hsba-audit-routes";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";

export default async function HsbaReportLegacyPage({ searchParams }: { searchParams: Promise<{ type?: string; period?: string }> }) {
  const { type, period } = await searchParams;
  redirect(hsbaAuditHref(normalizeInternalAuditType(type), "report", period ? `period=${encodeURIComponent(period)}` : ""));
}
