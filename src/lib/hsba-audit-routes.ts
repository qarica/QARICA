import type { InternalAuditType } from "@/lib/internal-audit-types";

// Mỗi loại bảng kiểm là một menu con riêng trong Quản lý HSBA, mỗi menu có 3 trang: Tổng quan, Mẫu bảng kiểm, Báo cáo.
export const HSBA_AUDIT_KIND_SLUG: Record<InternalAuditType, string> = {
  HSBA: "chat-luong",
  PHAC_DO_DIEU_TRI: "phac-do-dieu-tri",
  QTKT_NOI_TRU: "quy-trinh-ky-thuat",
};

export const HSBA_AUDIT_DESTINATIONS = [
  { dest: "overview", slug: "", label: "Tổng quan" },
  { dest: "checklist", slug: "mau-bang-kiem", label: "Mẫu bảng kiểm" },
  { dest: "report", slug: "bao-cao", label: "Báo cáo" },
] as const;
export type HsbaAuditDestination = (typeof HSBA_AUDIT_DESTINATIONS)[number]["dest"];

export function auditTypeFromKind(kind: string | undefined | null): InternalAuditType | null {
  const found = (Object.entries(HSBA_AUDIT_KIND_SLUG) as [InternalAuditType, string][]).find(([, slug]) => slug === kind);
  return found ? found[0] : null;
}

export function hsbaAuditHref(type: InternalAuditType, dest: HsbaAuditDestination = "overview", query = "") {
  const d = HSBA_AUDIT_DESTINATIONS.find((x) => x.dest === dest)!;
  return `/hsba-audit/${HSBA_AUDIT_KIND_SLUG[type]}${d.slug ? `/${d.slug}` : ""}${query ? `?${query}` : ""}`;
}
