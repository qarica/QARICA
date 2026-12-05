import { redirect } from "next/navigation";
import { hsbaAuditHref } from "@/lib/hsba-audit-routes";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";

export default async function HsbaChecklistLegacyPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  redirect(hsbaAuditHref(normalizeInternalAuditType((await searchParams).type), "checklist"));
}
