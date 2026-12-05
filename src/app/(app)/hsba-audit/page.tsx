import { redirect } from "next/navigation";
import { hsbaAuditHref } from "@/lib/hsba-audit-routes";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";

// Đường dẫn cũ /hsba-audit?type=... chuyển sang menu con của đúng loại.
export default async function HsbaAuditLegacyPage({ searchParams }: { searchParams: Promise<{ type?: string; attention?: string }> }) {
  const { type, attention } = await searchParams;
  redirect(hsbaAuditHref(normalizeInternalAuditType(type), "overview", attention ? `attention=${encodeURIComponent(attention)}` : ""));
}
