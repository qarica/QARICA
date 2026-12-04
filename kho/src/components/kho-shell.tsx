"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "@/components/icon";
import type { OrganizationInfo, UserContext } from "@/lib/types";

const NAV = [
  { href: "/lab-supplies/hoa-chat", label: "Kho hóa chất", icon: "droplets" },
  { href: "/lab-supplies/vat-tu", label: "Kho vật tư", icon: "archive" },
];

// Khung trang của ứng dụng Bưởi Food (Kho xét nghiệm độc lập): chỉ có 2 menu Kho, không có module nào khác.
export function KhoShell({ children, user, organization }: { children: React.ReactNode; user: UserContext; organization: OrganizationInfo | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => { setMobileOpen(false); }, [pathname]);
  const current = NAV.find((n) => pathname.startsWith(n.href))?.label ?? "Kho";
  const initials = (user.fullName || user.email || "K").trim().split(/\s+/).slice(-2).map((s) => s[0]?.toUpperCase()).join("");

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return <div className="workspace-app">
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="sidebar-brand"><div className="brand-mark"><Icon name="droplets" size={26} /></div><div className="sidebar-brand-copy"><strong>BƯỞI FOOD</strong><span>{organization?.short_name || organization?.name || "Hóa chất · Vật tư"}</span></div><button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Đóng menu"><Icon name="x" /></button></div>
      <nav id="kho-main-navigation" className="sidebar-nav" aria-label="Điều hướng chính">
        {NAV.map((n) => <Link key={n.href} href={n.href} className={`nav-link ${pathname.startsWith(n.href) ? "active" : ""}`}><span className="nav-icon"><Icon name={n.icon} size={18} /></span><span className="nav-link-label">{n.label}</span></Link>)}
      </nav>
    </aside>
    {mobileOpen ? <button className="sidebar-overlay" onClick={() => setMobileOpen(false)} aria-label="Đóng menu" /> : null}
    <div className="main-shell">
      <header className="topbar qarica-topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Mở menu" aria-expanded={mobileOpen} aria-controls="kho-main-navigation"><Icon name="menu" /></button><span className="mobile-current-page">{current}</span></div>
        <div className="topbar-right"><span className="profile-copy" title={user.email ?? ""}>{user.fullName || user.email}</span><span className="avatar" aria-hidden="true">{initials}</span><button className="icon-button" onClick={signOut} title="Đăng xuất" aria-label="Đăng xuất"><Icon name="logout" size={18} /></button></div></header>
      <main className="content">{children}</main>
    </div>
  </div>;
}
