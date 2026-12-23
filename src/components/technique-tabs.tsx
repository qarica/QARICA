"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: { href: string; label: string; title?: string; admin?: boolean }[] = [
  { href: "/technique-catalog/tong-quan", label: "Tổng quan" },
  { href: "/technique-catalog", label: "Danh mục BV", title: "Danh mục bệnh viện" },
  { href: "/technique-catalog/tra-cuu-tt23", label: "Tra cứu TT23", title: "Tra cứu danh mục Bộ ban hành" },
  { href: "/technique-catalog/qtkt", label: "Thư viện QTKT" },
  { href: "/technique-catalog/phe-duyet", label: "Phê duyệt", title: "Phê duyệt theo khoa" },
  { href: "/technique-catalog/phan-quyen", label: "Phân quyền", title: "Phân quyền bác sĩ" },
  { href: "/technique-catalog/du-lieu-nguon", label: "Dữ liệu nguồn", title: "Dữ liệu nguồn & chuẩn hóa" },
];

export function TechniqueTabs({ canManage = false }: { canManage?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="module-tabs" aria-label="Điều hướng danh mục kỹ thuật">
      {TABS.filter((t) => canManage || !t.admin).map((t) => <Link key={t.href} href={t.href} title={t.title} className={pathname === t.href ? "active" : ""}>{t.label}</Link>)}
    </nav>
  );
}
