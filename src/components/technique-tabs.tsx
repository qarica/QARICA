"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: { href: string; label: string; admin?: boolean }[] = [
  { href: "/technique-catalog/tong-quan", label: "Tổng quan" },
  { href: "/technique-catalog", label: "Danh mục kỹ thuật" },
  { href: "/technique-catalog/phe-duyet", label: "Phê duyệt theo khoa" },
  { href: "/technique-catalog/chuan-hoa-tt23", label: "Chuẩn hóa TT23" },
  { href: "/technique-catalog/phan-quyen", label: "Phân quyền bác sĩ" },
  { href: "/technique-catalog/doi-chieu", label: "Đối chiếu nguồn", admin: true },
  { href: "/technique-catalog/nhap-nguon", label: "Nhập dữ liệu nguồn", admin: true },
];

export function TechniqueTabs({ canManage = false }: { canManage?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="module-tabs" aria-label="Điều hướng danh mục kỹ thuật">
      {TABS.filter((t) => canManage || !t.admin).map((t) => <Link key={t.href} href={t.href} className={pathname === t.href ? "active" : ""}>{t.label}</Link>)}
    </nav>
  );
}
