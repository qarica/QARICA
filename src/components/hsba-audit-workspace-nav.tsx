"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HSBA_AUDIT_DESTINATIONS, hsbaAuditHref } from "@/lib/hsba-audit-routes";
import type { InternalAuditType } from "@/lib/internal-audit-types";

// Ba trang của từng loại bảng kiểm: Tổng quan, Mẫu bảng kiểm, Báo cáo. Loại do menu con ở sidebar quyết định nên không còn
// thanh chọn loại. Dùng class chung .module-tabs (CSS toàn cục, không dính lỗi scope của styled-jsx).
export function HsbaAuditWorkspaceNav({ auditType }: { auditType: InternalAuditType }) {
  const pathname = usePathname();
  return (
    <nav className="module-tabs" aria-label="Điều hướng bảng kiểm">
      {HSBA_AUDIT_DESTINATIONS.map((d) => {
        const href = hsbaAuditHref(auditType, d.dest);
        return (
          <Link key={d.dest} href={href} className={pathname === href ? "active" : ""}>
            {d.label}
          </Link>
        );
      })}
    </nav>
  );
}
