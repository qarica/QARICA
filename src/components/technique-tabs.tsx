"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// more: tab phụ nằm trong nút "⋯ Thêm" (anh chọn 25/12: thanh tab chỉ 4 tab chính).
const TABS: { href: string; label: string; title?: string; admin?: boolean; more?: boolean }[] = [
  { href: "/technique-catalog/tong-quan", label: "Tổng quan" },
  { href: "/technique-catalog", label: "Danh mục BV", title: "Danh mục bệnh viện" },
  { href: "/technique-catalog/tra-cuu-tt23", label: "Tra cứu TT23", title: "Tra cứu danh mục Bộ ban hành" },
  { href: "/technique-catalog/qtkt", label: "Thư viện QTKT" },
  { href: "/technique-catalog/phe-duyet", label: "Phê duyệt", title: "Phê duyệt theo khoa" , more: true },
  { href: "/technique-catalog/phan-quyen", label: "Phân quyền", title: "Phân quyền bác sĩ" , more: true },
  { href: "/technique-catalog/du-lieu-nguon", label: "Dữ liệu nguồn", title: "Dữ liệu nguồn & chuẩn hóa" , more: true },
];

export function TechniqueTabs({ canManage = false }: { canManage?: boolean }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  // On a phone the tab row scrolls sideways; keep the open tab in view.
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("a.active");
    if (el && nav.current && nav.current.scrollWidth > nav.current.clientWidth) nav.current.scrollLeft = el.offsetLeft - 8;
  }, [pathname]);
  const shown = TABS.filter((t) => canManage || !t.admin);
  const extra = shown.filter((t) => t.more && pathname !== t.href);
  return (
    <nav ref={nav} className="module-tabs" aria-label="Điều hướng danh mục kỹ thuật">
      {shown.filter((t) => !t.more || pathname === t.href).map((t) => <Link key={t.href} href={t.href} title={t.title} className={pathname === t.href ? "active" : ""}>{t.label}</Link>)}
      {extra.length ? <details className="module-tabs-more">
        <summary aria-label="Thêm tab">⋯ Thêm</summary>
        <div className="module-tabs-more-list" role="menu">{extra.map((t) => <Link key={t.href} href={t.href} title={t.title} role="menuitem">{t.label}</Link>)}</div>
      </details> : null}
    </nav>
  );
}
