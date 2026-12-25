"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import type { NavGroup, NavItem, OrganizationInfo, UserContext } from "@/lib/types";
import { adminLandingHref, visibleWorkspaceForPath, workspaceRootForPath } from "@/lib/workspace-navigation";
import { Icon } from "@/components/icon";
import { YearSelector } from "@/components/year-selector";
import { NotificationBell } from "@/components/notification-bell";
import { GlobalSearch } from "@/components/global-search";
import { GROUP_TONES } from "@/lib/module-catalog";

type AttentionState = Record<string, { count: number; urgent: boolean }>;


const NAV_ICON_TONE: Record<string, string> = {
  "/dashboard": "overview", "/tasks": "work", "/calendar": "calendar", "/emr": "measure",
  "/plans": "plan", "/indicators": "measure", "/assessments": "assessment",
  "/incidents": "incident", "/risks": "risk", "/findings": "capa",
  "/improvement/projects": "improvement", "/evidence": "evidence",
  "/analytics": "analytics", "/admin": "system",
};



// Single source of truth for "is this child the active route" - shared by the
// per-link active class and by the accordion group's auto-expand resolution,
// so the two never drift apart.
function hrefMatches(pathname: string, href: string) {
  const baseHref = href.split("?")[0];
  return pathname === baseHref || (baseHref !== "/dashboard" && pathname.startsWith(`${baseHref}/`));
}

// Khi các trang con của workspace là từng dòng riêng trong sidebar (vd /risks và /risks/score-tool), chỉ dòng có đường dẫn
// khớp DÀI NHẤT được sáng - không để /risks/score-tool làm sáng luôn dòng Risk Register (/risks).
let ALL_NAV_HREFS: string[] = [];
function isChildActive(pathname: string, child: NavItem, currentWorkspaceRoot: string | null) {
  if (child.workspaceRoot) return currentWorkspaceRoot === child.workspaceRoot;
  if (!hrefMatches(pathname, child.href)) return false;
  const own = child.href.split("?")[0].length;
  return !ALL_NAV_HREFS.some((href) => href.split("?")[0].length > own && hrefMatches(pathname, href));
}

// Nhóm là tập các module độc lập (có ít nhất một dòng là workspace) → bung thành các dòng cấp 1; nhóm chỉ là các trang của một module thì giữ 1 dòng + thanh tab.
function isModuleGroup(group: NavGroup) { return group.children.length > 1 && group.children.some((c) => !!c.workspaceRoot); }
const GROUPS_WITH_OWN_TABS = new Set(["technique-catalog"]); // trang có thanh tab riêng đầy đủ hơn (kèm "Bộ DMKT TT23")
const SECTION_TABS_CSS = `
.section-tabs{display:flex;gap:2px;padding:3px;margin:0 0 14px;background:#eef2f7;border-radius:10px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin}
.section-tabs a{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;border-radius:8px;padding:7px 12px;font-weight:700;font-size:12px;color:#475569;white-space:nowrap}
.section-tabs a:hover{background:#f8fafc}
.section-tabs a.active{background:#fff;color:#172554;box-shadow:0 1px 4px rgba(15,31,54,.14)}
.section-tabs .st-menu{position:relative;flex:0 0 auto}
.section-tabs .st-menu>button{display:inline-flex;align-items:center;gap:6px;border:0;background:transparent;border-radius:8px;padding:7px 12px;font-weight:700;font-size:12px;color:#475569;white-space:nowrap;cursor:pointer}
.section-tabs .st-menu>button:hover{background:#f8fafc}
.section-tabs .st-menu>button.active{background:#fff;color:#172554;box-shadow:0 1px 4px rgba(15,31,54,.14)}
.section-tabs .st-menu-list{position:absolute;z-index:30;top:calc(100% + 4px);left:0;min-width:230px;max-height:60vh;overflow-y:auto;background:#fff;border:1px solid #e2e8f0;border-radius:10px;box-shadow:0 12px 32px rgba(15,31,54,.16);padding:4px;display:flex;flex-direction:column}
.section-tabs .st-menu-list a{border-radius:7px;padding:8px 10px}
.section-tabs{overflow:visible;flex-wrap:wrap}
.section-tabs-slot .section-tabs{margin:0}
.section-tabs .st-badge{font-size:10px;font-weight:800;background:#fef3c7;color:#92400e;border-radius:999px;padding:1px 6px}
.section-tabs .st-badge.urgent{background:#fee2e2;color:#b91c1c}
`;

export function AppShell({ children, user, organization, navGroups, year }: { children: React.ReactNode; user: UserContext; organization: OrganizationInfo | null; navGroups: NavGroup[]; year: number; }) {
  const pathname = usePathname(); const router = useRouter(); const supabase = useMemo(() => createClient(), []);
  ALL_NAV_HREFS = navGroups.flatMap((group) => group.children.filter((child) => !child.workspaceRoot).map((child) => child.href));
  const [mobileOpen, setMobileOpen] = useState(false); const [profileOpen, setProfileOpen] = useState(false); const [navigating, setNavigating] = useState(false); const [sidebarCollapsed, setSidebarCollapsed] = useState(false); const [attention, setAttention] = useState<AttentionState>({});
  const workspace = visibleWorkspaceForPath(pathname, user); const currentWorkspaceRoot = workspaceRootForPath(pathname); const adminHref = adminLandingHref(user);
  // "Việc của tôi" is intentionally not a sidebar nav group (see navigation.ts)
  // - it lives here, in the topbar, so it is reachable in one click from
  // every screen instead of one accordion-expand away like the business
  // modules. Gated the same way the old sidebar entry was (tasks.view).
  const canSeeMyWork = user.permissions.includes("tasks.view");
  const myWorkBadgeCount = attention["/tasks"]?.count ?? 0;
  // Explicit request: "Lịch QLCL" từng chỉ nằm trong accordion ĐIỀU HÀNH CHẤT
  // LƯỢNG (mở nhóm rồi mới bấm được) - đưa ra topbar để xem lịch trong 1 lần
  // bấm từ bất kỳ màn hình nào, giống cách "Việc của tôi" đã làm. Gate theo
  // đúng permission set mà /calendar/page.tsx đã yêu cầu.
  const canSeeCalendar = ["dashboard.view","tasks.view","plans.view","plans.manage","monitoring.view","monitoring.perform","inspections.view"].some((code) => user.permissions.includes(code));
  // Báo cáo thực tế: "Mất chổ xem sổ ghi chú" - sau khi bỏ "Sổ tay cá nhân"
  // khỏi sidebar, cách DUY NHẤT để XEM lại các ghi chú đã lưu là mở panel ghi
  // nhanh (FAB góc dưới phải, biểu tượng bút - gợi ý "viết mới" chứ không
  // phải "xem lại") rồi bấm đúng icon nhỏ book-open bên trong panel đó. Thêm
  // hẳn 1 nút topbar riêng dẫn thẳng /me, cùng cách Việc của tôi/Lịch QLCL đã
  // làm - /me (PersonalWorkspacePage) không yêu cầu permission riêng nào nên
  // nút này hiện cho mọi người dùng đã đăng nhập.

  const [openTabMenu, setOpenTabMenu] = useState<string | null>(null);
  // Thanh tab đặt NGAY DƯỚI ô tiêu đề của trang (không nằm trên đầu). Tiêu đề trang do từng page tự vẽ nên shell tìm tiêu đề
  // (h1, hoặc h2 của EMR) rồi chèn một "slot" ngay sau khối tiêu đề và portal thanh tab vào đó. Không tìm thấy thì để tab ở đầu trang.
  const [tabSlot, setTabSlot] = useState<HTMLElement | null>(null);
  const [tabsWanted, setTabsWanted] = useState<string | null>(null); // tên module (sidebar) khi trang có thanh tab
  useEffect(() => { setNavigating(false); setProfileOpen(false); setMobileOpen(false); setOpenTabMenu(null); }, [pathname]);
  useEffect(() => {
    if (!openTabMenu) return;
    const close = (e: Event) => { if (!(e.target as HTMLElement | null)?.closest?.(".st-menu")) setOpenTabMenu(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenTabMenu(null); };
    document.addEventListener("click", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", esc); };
  }, [openTabMenu]);
  useEffect(() => { try { setSidebarCollapsed(window.localStorage.getItem("qlcl-sidebar-collapsed") === "1"); } catch {} }, []);
  // Anh yêu cầu 25/12/2026 ("Trùng lặp tiêu đề"): tiêu đề trang chỉ hiện một lần, trên thanh trên.
  // Lấy chữ của tiêu đề lớn đầu tiên trong vùng nội dung, đưa lên thanh trên, và ẩn tiêu đề đó trong trang
  // (vẫn giữ cho trình đọc màn hình). Dòng mô tả và các nút của trang giữ nguyên.
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  useEffect(() => {
    const main = document.querySelector(".workspace-app main");
    if (!main) return;
    let raf = 0;
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h1 = main.querySelector("h1");
        if (!h1) { setPageTitle(null); return; }
        h1.classList.add("qarica-h1-in-topbar");
        h1.closest(".page-header")?.classList.add("qarica-title-in-topbar");
        const text = (h1.textContent || "").replace(/\s+/g, " ").trim();
        setPageTitle(text || null);
      });
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(main, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  useEffect(() => {
    let active = true;
    async function loadAttention() {
      try {
        const res = await fetch("/api/notifications/attention", { cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !body.ok) throw new Error(body.error || "Không tải được attention.");
        if (active) setAttention(body.attention || {});
      } catch (err) {
        console.error("[AppShell] failed to load sidebar attention counts", err);
      }
    }
    void loadAttention();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadAttention();
    }, 60_000);
    const onFocus = () => { if (document.visibilityState === "visible") void loadAttention(); };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [pathname]);

  function toggleSidebarCollapsed() { setSidebarCollapsed((current) => { const next = !current; try { window.localStorage.setItem("qlcl-sidebar-collapsed", next ? "1" : "0"); } catch {} return next; }); }
  async function logout() { await supabase.auth.signOut(); router.replace("/login"); router.refresh(); }
  const initials = (user.fullName || user.email || "QL").split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join("").toUpperCase();
  const displayName = user.fullName || (user.email ? user.email.split("@")[0] : "Người dùng");
  function startNavigation(href: string) { const target = href.split("?")[0]; if (target !== pathname) setNavigating(true); setMobileOpen(false); }
  function renderBadge(badge: { count: number; urgent: boolean } | undefined, className = "nav-attention-badge") { if (!badge?.count) return null; return <span className={`${className} ${badge.urgent ? "urgent" : "warning"}`}>{badge.count > 99 ? "99+" : badge.count}</span>; }
  function renderChild(item: NavItem, asGroupLink?: boolean, tone?: string) { const baseHref = item.href.split("?")[0]; const itemRoot = item.workspaceRoot || baseHref; const active = isChildActive(pathname, item, currentWorkspaceRoot); const badge = attention[itemRoot]; return <Link key={`${itemRoot}:${item.label}`} href={item.href} prefetch={false} aria-current={active ? "page" : undefined} className={asGroupLink ? `nav-link nav-group-link ${active ? "active" : ""}` : `nav-link nav-child-link ${active ? "active" : ""}`} title={`${item.label}${badge?.count ? ` · ${badge.count} việc cần chú ý` : ""}`} onMouseEnter={() => router.prefetch(item.href)} onFocus={() => router.prefetch(item.href)} onClick={() => startNavigation(item.href)}><span className={`nav-icon ${asGroupLink ? `nav-group-icon tone-${tone}` : ""} ${NAV_ICON_TONE[itemRoot] || "overview"}`} aria-hidden="true"><Icon name={item.icon} size={18} /></span><span className="nav-link-label">{item.label}</span>{renderBadge(badge)}</Link>; }
  // A group with exactly one authorized child (EMR; Cấu hình hệ thống) has
  // nothing to expand - showing it as a collapsible accordion with a chevron
  // promises children that never appear. Promote it to a plain top-level link
  // instead, styled like a Level-1 item, so there is never an "expand reveals
  // only 1 item" moment.
  function renderGroup(group: NavGroup, index: number) {
    const prev = navGroups.filter((g) => !g.footer)[index - 1];
    const title = !group.footer && group.section && group.section !== prev?.section ? <div className="nav-section-title" key={`${group.id}-section`}>{group.section}</div> : null;
    return <Fragment key={group.id}>{title}{renderGroupBody(group, index)}</Fragment>;
  }
  function renderGroupBody(group: NavGroup, index: number) {
    const isActiveGroup = group.children.some((child) => isChildActive(pathname, child, currentWorkspaceRoot));
    const tone = GROUP_TONES[index % GROUP_TONES.length];
    if (group.children.length === 1) return renderChild(group.children[0], true, tone);
    // Nhóm gồm nhiều module độc lập (mỗi dòng là một workspace có thanh tab riêng, vd Quản lý chất lượng): mỗi module là một dòng cấp 1.
    if (isModuleGroup(group)) return <Fragment key={group.id}>{group.children.map((c) => renderChild(c, true, tone))}</Fragment>;
    // Sidebar chỉ hiện cấp 1: bấm nhóm là vào trang đầu của nhóm; các trang con nằm ở thanh tab ngang đầu trang (SectionTabs).
    // Khi thu gọn sidebar, di chuột vào biểu tượng vẫn bung danh sách trang con (flyout) để đi nhanh.
    const landing = group.children[0];
    const groupBadge = group.children.reduce((n, c) => n + (attention[c.workspaceRoot || c.href.split("?")[0]]?.count ?? 0), 0);
    const groupUrgent = group.children.some((c) => attention[c.workspaceRoot || c.href.split("?")[0]]?.urgent);
    return <div className={`nav-group nav-group-level1 ${isActiveGroup ? "active-context" : ""}`} key={group.id}><Link href={landing.href} prefetch={false} aria-current={isActiveGroup ? "page" : undefined} className={`nav-link nav-group-link ${isActiveGroup ? "active" : ""}`} title={group.label} onMouseEnter={() => router.prefetch(landing.href)} onFocus={() => router.prefetch(landing.href)} onClick={() => startNavigation(landing.href)}><span className={`nav-icon nav-group-icon tone-${tone}`} aria-hidden="true"><Icon name={group.icon} size={18} /></span><span className="nav-link-label">{group.label}</span>{renderBadge(groupBadge ? { count: groupBadge, urgent: groupUrgent } : undefined)}</Link><div className="nav-group-flyout"><div className="nav-group-flyout-title">{group.label}</div>{group.children.map((c) => renderChild(c))}</div></div>;
  }
  // Thanh tab cấp 2: các trang con của nhóm đang mở (cùng nguồn navGroups, cùng quyền với sidebar). Nhóm đã tự có thanh tab trong trang
  // thì không lặp lại (hiện chỉ Danh mục kỹ thuật).
  const activeGroup = navGroups.find((g) => g.children.some((c) => isChildActive(pathname, c, currentWorkspaceRoot)));
  // Các dòng liền nhau cùng tabGroup gộp thành một nút xổ xuống (vd "Hạng mục" của EMR, "Bảng kiểm" của HSBA).
  const tabEntries: Array<{ kind: "link"; item: NavItem } | { kind: "menu"; label: string; items: NavItem[] }> = [];
  for (const c of activeGroup?.children ?? []) {
    const last = tabEntries[tabEntries.length - 1];
    if (c.tabGroup && last?.kind === "menu" && last.label === c.tabGroup) last.items.push(c);
    else if (c.tabGroup) tabEntries.push({ kind: "menu", label: c.tabGroup, items: [c] });
    else tabEntries.push({ kind: "link", item: c });
  }
  function renderTabLink(c: NavItem, inMenu = false) {
    const on = isChildActive(pathname, c, currentWorkspaceRoot); const b = attention[c.workspaceRoot || c.href.split("?")[0]];
    return <Link key={`${c.href}:${c.label}`} href={c.href} prefetch={false} role={inMenu ? "menuitem" : undefined} aria-current={on ? "page" : undefined} className={on ? "active" : ""} onClick={() => startNavigation(c.href)}>{c.label}{b?.count ? <span className={`st-badge ${b.urgent ? "urgent" : ""}`}>{b.count > 99 ? "99+" : b.count}</span> : null}</Link>;
  }
  const sectionTabs = activeGroup && activeGroup.children.length > 1 && !isModuleGroup(activeGroup) && !GROUPS_WITH_OWN_TABS.has(activeGroup.id)
    ? <nav className="section-tabs" aria-label={activeGroup.label}>
        <style>{SECTION_TABS_CSS}</style>
        {tabEntries.map((entry) => {
          if (entry.kind === "link") return renderTabLink(entry.item);
          const activeChild = entry.items.find((c) => isChildActive(pathname, c, currentWorkspaceRoot));
          const open = openTabMenu === entry.label;
          return <span className="st-menu" key={`menu:${entry.label}`}>
            <button type="button" className={activeChild ? "active" : ""} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpenTabMenu(open ? null : entry.label)}>{activeChild ? activeChild.label : entry.label}<Icon name="chevron-down" size={13} /></button>
            {open ? <div className="st-menu-list" role="menu">{entry.items.map((c) => renderTabLink(c, true))}</div> : null}
          </span>;
        })}
      </nav>
    : null;
  const tabsLabel = sectionTabs && activeGroup ? activeGroup.label : null;
  // Tên tiêu đề trang = tên dòng ở sidebar, chỉ áp cho trang danh sách của mục (đúng href của mục), không đụng trang chi tiết
  // (tiêu đề của bản ghi). Nhóm có thanh tab: tên nhóm; mục đơn / module: tên mục.
  const activeEntry = activeGroup?.children.find((c) => isChildActive(pathname, c, currentWorkspaceRoot));
  const normPath = (v: string) => v.split("?")[0].replace(/\/+$/, "") || "/";
  const titleLabel = activeGroup && activeEntry && normPath(pathname) === normPath(activeEntry.href)
    ? (tabsLabel ? activeGroup.label : activeEntry.label) : null;
  const groupLabel = activeGroup?.label ?? null;
  useEffect(() => {
    setTabsWanted(tabsLabel);
    if (!tabsLabel && !titleLabel) { setTabSlot(null); return; }
    const content = document.querySelector("main.content");
    if (!content) return;
    let slot: HTMLElement | null = null;
    let heading: HTMLElement | null = null; let original: string | null = null;
    const restoreTitle = () => { if (heading?.firstChild && original !== null && heading.childNodes.length === 1) heading.firstChild.nodeValue = original; heading = null; original = null; };
    const sync = () => {
      const h = (content.querySelector("h1") ?? content.querySelector(".emr-title h2")) as HTMLElement | null;
      if (!h) return;
      // Tên tiêu đề trang = tên module ở sidebar (đổi nội dung nút văn bản sẵn có để không phá việc React cập nhật).
      if (h !== heading) { restoreTitle(); heading = h; original = h.childNodes.length === 1 && h.firstChild?.nodeType === 3 ? h.firstChild.nodeValue : null; }
      // Trang tự có thanh tab riêng (vd. Danh mục kỹ thuật): tên module, không phải tên tab con ("Tổng quan").
      const label = content.querySelector(".module-tabs") && groupLabel ? groupLabel : titleLabel;
      if (original !== null && h.firstChild && label && h.firstChild.nodeValue !== label) h.firstChild.nodeValue = label;
      if (!tabsLabel || (slot && slot.isConnected && slot.previousElementSibling)) return;
      let el: HTMLElement = h.closest(".page-header") as HTMLElement | null ?? h;
      while (el.parentElement && el.parentElement !== content && !el.parentElement.classList.contains("page-flip-stage") && !el.parentElement.classList.contains("practice-management-page") && el.parentElement.children.length < 3) el = el.parentElement;
      if (!el.parentElement || el.parentElement === content || el.parentElement.classList.contains("page-flip-stage") || !el.nextElementSibling) return; // không tìm được khối tiêu đề riêng → giữ tab ở đầu trang
      slot?.remove();
      slot = document.createElement("div"); slot.className = "section-tabs-slot";
      el.insertAdjacentElement("afterend", slot);
      setTabSlot(slot);
    };
    sync();
    let raf = 0;
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); });
    mo.observe(content, { childList: true, subtree: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); restoreTitle(); slot?.remove(); setTabSlot(null); };
  }, [pathname, tabsLabel, titleLabel, groupLabel]);
  const mainNavGroups = navGroups.filter((group) => !group.footer);
  const footerNavGroups = navGroups.filter((group) => group.footer);
  const currentNavLabel = navGroups.flatMap((group) => group.children)
    .filter((item) => pathname === item.href.split("?")[0] || pathname.startsWith(item.href.split("?")[0] + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.label ?? workspace?.title ?? "Tổng quan";

  // Default must match globals.css's --brand (navy, theme refresh
  // 2026-10-15). Keeping this default in sync with globals.css means
  // organizations that haven't set a custom primary_color see the exact
  // same brand color as the rest of the app, not a stale fallback.
  return <div className="app-root workspace-app" style={{ ["--brand" as string]: organization?.primary_color || "#1D4ED8" }}>
    <style>{`
      .workspace-app{--sidebar-width:280px;--sidebar-collapsed-width:76px;background:#f5f8fc;color:#0f172a}
      .workspace-app .main-shell{margin-left:var(--sidebar-width);padding-top:68px;transition:margin-left .2s}
      .workspace-app .main-shell.sidebar-collapsed{margin-left:var(--sidebar-collapsed-width)}
      .workspace-app .sidebar{width:var(--sidebar-width);transition:width .2s,transform .2s}
      /* Đường dọc + nút tròn ở mép sidebar (kiểu UMC): bấm để thu gọn/mở rộng. Chỉ hiện trên màn hình rộng. */
      .workspace-app .sidebar-handle{position:fixed;top:50%;left:calc(var(--sidebar-width) - 15px);width:30px;height:30px;margin-top:-15px;z-index:42;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid #8fb4e8;background:#fff;color:#1d4ed8;box-shadow:0 2px 8px rgba(29,78,216,.22);padding:0;transition:left .2s,background-color .15s,box-shadow .15s}
      .workspace-app .sidebar-handle.collapsed{left:calc(var(--sidebar-collapsed-width) - 15px)}
      .workspace-app .sidebar-handle:hover{background:#eef2ff;box-shadow:0 3px 12px rgba(29,78,216,.35)}
      .workspace-app .sidebar-handle:focus-visible{outline:2px solid #1d4ed8;outline-offset:2px}
      @media(max-width:860px){.workspace-app .sidebar-handle{display:none}}
      .workspace-app .sidebar.collapsed{width:var(--sidebar-collapsed-width)}
      .workspace-app .sidebar.collapsed .sidebar-brand-copy,.workspace-app .sidebar.collapsed .nav-label,.workspace-app .sidebar.collapsed .nav-link-label,.workspace-app .sidebar.collapsed .nav-group-label,.workspace-app .sidebar.collapsed .sidebar-bottom{display:none}
      .workspace-app .sidebar.collapsed .sidebar-brand{padding:14px 8px;justify-content:center}
      .workspace-app .sidebar.collapsed .brand-mark{width:38px;height:38px}
      .workspace-app .sidebar.collapsed .brand-mark img{width:38px;height:38px}
      .workspace-app .sidebar.collapsed .sidebar-collapse{position:absolute;right:-14px;top:56px;background:#fff;border:1px solid #dbe4f0;color:#1D4ED8;box-shadow:0 3px 10px rgba(29,78,216,.16)}
      .workspace-app .sidebar.collapsed .nav-link{margin:3px 8px;padding:10px;justify-content:center}
      .workspace-app .sidebar.collapsed .nav-group-header{justify-content:center;margin:3px 8px;padding:10px}
      .workspace-app .sidebar.collapsed .nav-group-chevron{display:none}
      .workspace-app .sidebar.collapsed .nav-group-children{display:none!important}
      .workspace-app .sidebar.collapsed .nav-group{position:relative}
      .workspace-app .sidebar.collapsed .nav-group-flyout{display:none;position:absolute;left:calc(100% + 8px);top:0;min-width:236px;max-height:calc(100vh - 24px);overflow-y:auto;background:#fff;border:1px solid #e5eaf2;border-radius:12px;box-shadow:0 18px 40px rgba(15,23,42,.16);padding:8px;z-index:70}
      .workspace-app .sidebar.collapsed .nav-group:hover .nav-group-flyout,.workspace-app .sidebar.collapsed .nav-group:focus-within .nav-group-flyout{display:block}
      .workspace-app .sidebar.collapsed .nav-group-flyout .nav-child-link{margin:2px 0}
      .workspace-app .sidebar.collapsed .nav-group-flyout .nav-link-label{display:inline}
      .workspace-app .sidebar:not(.collapsed) .sidebar-collapse{margin-left:auto;color:#64748b;background:#fff;border:1px solid #e5eaf2}
      .workspace-app .qarica-topbar{background:#ffffff!important;background-image:none!important;backdrop-filter:none;border-bottom:1px solid #e5eaf2;min-height:68px;padding:10px 22px;box-shadow:0 1px 2px rgba(15,23,42,.03);color:#0f172a}
      .workspace-app .topbar:before{content:none}
      .workspace-app .topbar{position:fixed;left:var(--sidebar-width,280px);right:0;width:auto;max-width:none;display:flex;align-items:center;gap:16px}
      .workspace-app .main-shell.sidebar-collapsed .topbar{left:var(--sidebar-collapsed-width,76px)}
      .workspace-app .topbar-left,.workspace-app .topbar-right{position:relative;z-index:1}
      .workspace-app .topbar-left{display:flex;align-items:center;gap:16px;min-width:0;flex:1 1 auto}
      .workspace-app .qarica-header-brand{display:flex;align-items:center;gap:12px;min-width:0}
      .workspace-app .qarica-header-mark{display:none}
      .workspace-app .qarica-header-name{display:none}
      .workspace-app .qarica-header-divider{display:none}
      .workspace-app .org-title strong{color:#0f172a;font-size:14px;letter-spacing:-.01em}
      .workspace-app .org-title span{color:#64748b;font-size:10px;letter-spacing:.04em}
      .workspace-app .mobile-brand-name{display:none}
      .workspace-app .mobile-current-page{display:none}
      @media(max-width:760px){
        .workspace-app .mobile-current-page{
          display:block;max-width:min(48vw,230px);overflow:hidden;text-overflow:ellipsis;
          white-space:nowrap;font-size:14px;font-weight:800;letter-spacing:-.015em;color:#172b4d;
        }
        .workspace-app .qarica-header-brand{display:none!important}
        .workspace-app .topbar-left{min-width:0;gap:9px}
      }
      .workspace-app .qarica-desktop-tagline{display:none}
      .workspace-app .top-search{position:relative;display:flex;align-items:center;gap:8px;background:#f1f5f9;border:1px solid #e5eaf2;border-radius:10px;padding:0 12px;height:38px;flex:1 1 auto;min-width:0;max-width:420px;color:#94a3b8}
      .workspace-app .top-search input{border:0;background:transparent;outline:none;font-size:13px;color:#0f172a;flex:1;min-width:0}
      .workspace-app .top-search input::placeholder{color:#94a3b8}
      .workspace-app .top-search-kbd{font-size:10px;font-weight:700;color:#94a3b8;border:1px solid #e2e8f0;border-radius:6px;padding:2px 6px;background:#fff;flex:0 0 auto}
      .workspace-app .top-search-panel{position:absolute;top:calc(100% + 8px);left:0;right:0;background:#fff;border:1px solid #e5eaf2;border-radius:12px;box-shadow:0 18px 40px rgba(15,23,42,.14);overflow:hidden;z-index:60;max-height:360px;overflow-y:auto}
      .workspace-app .top-search-item{display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;padding:10px 14px;border:0;border-bottom:1px solid #f1f5f9;background:#fff;cursor:pointer}
      .workspace-app .top-search-item:hover{background:#f8fafc}
      .workspace-app .top-search-item-label{font-size:10px;font-weight:800;color:#1D4ED8;text-transform:uppercase}
      .workspace-app .top-search-item strong{font-size:13px;color:#0f172a;font-weight:600}
      .workspace-app .top-search-empty{padding:14px;font-size:13px;color:#94a3b8;text-align:center}
      .workspace-app .assistant-topbar{border:1px solid #dbe4f0;background:#f8fafc;color:#1D4ED8;border-radius:14px;padding:9px 13px;gap:8px;transition:.2s;box-shadow:none}
      .workspace-app .assistant-topbar:hover,.workspace-app .assistant-topbar.active{background:#EEF2FF;border-color:#C7D2FE;color:#172554;transform:translateY(-1px)}
      .workspace-app .assistant-attention-badge{display:none}
      .workspace-app .header-icon,.workspace-app .icon-button{border-radius:12px}
      .workspace-app .header-icon{color:#475569;background:#fff;border:1px solid #e5eaf2}
      .workspace-app .header-icon:hover{color:#1D4ED8;background:#f8fafc;border-color:#dbe4f0}
      .workspace-app .profile-button{border:1px solid #e5eaf2;background:#fff;border-radius:14px;padding:5px 8px 5px 6px;gap:8px}
      .workspace-app .profile-button:hover{background:#f8fafc;border-color:#dbe4f0}
      .workspace-app .avatar{background:#1D4ED8;box-shadow:0 4px 10px rgba(29,78,216,.18)}
      .workspace-app .sidebar{background:#ffffff;border-right:1px solid #e5eaf2;color:#0f172a}
      .workspace-app .sidebar:before{content:none}
      .workspace-app .sidebar-brand{background:#ffffff;border-bottom:1px solid #e5eaf2}
      .workspace-app .brand-mark{width:40px;height:40px;border-radius:12px;background:transparent;box-shadow:none}
      .workspace-app .brand-mark img{width:40px;height:40px;display:block}
      .workspace-app .sidebar-brand-copy strong{color:#0f172a;font-size:16px;font-weight:700}
      .workspace-app .sidebar-brand-copy span{color:#64748b;font-size:10px}
      .workspace-app .nav-label{color:#94a3b8;font-size:11px;font-weight:700;letter-spacing:.06em;padding:14px 18px 6px}
      .workspace-app .nav-link{position:relative;border-radius:10px;margin:3px 10px;padding:10px 12px;color:#475569;border:1px solid transparent;box-shadow:none;font-weight:500;font-size:13px}
      .workspace-app .nav-link:hover{background:#f8fafc;border-color:#eef2f7;color:#0f172a}
      .workspace-app .nav-link.active{background:#EEF2FF;border-color:#C7D2FE;color:#172554;font-weight:700;box-shadow:0 1px 3px rgba(29,78,216,.08)}
      .workspace-app .nav-link.active:before{content:"";position:absolute;left:-10px;top:7px;bottom:7px;width:4px;border-radius:0 4px 4px 0;background:#1D4ED8}
      .workspace-app .nav-icon{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 26px;border-radius:8px;color:#64748b;background:transparent;transition:color .16s,background .16s}
      .workspace-app .nav-link.active .nav-icon{color:#1D4ED8;background:transparent}
      /* Yêu cầu tường minh "nên thiết kế sidebar sao cho phù hợp và đẹp hơn" -
         icon mỗi NHÓM (không phải từng mục con, để hàng mục con vẫn gọn/dễ
         quét mắt) tô badge màu tròn luân phiên, tái dùng đúng bộ tông
         GROUP_TONES đã dùng ở trang Danh mục module (/modules) - nhất quán
         màu sắc giữa 2 nơi, không bịa thêm màu mới. --brand-soft/--brand lấy
         từ globals.css, --brand tự đổi theo organization.primary_color (xem
         style inline ở gốc component) nên badge "tone-brand" cũng tự theo
         màu thương hiệu riêng của từng tổ chức. */
      /* 2026-11-14: đã bỏ nền màu theo tone (xem comment trên) - đối chiếu
         trực tiếp ảnh tham khảo Oryvia, icon sidebar ở MỌI cấp đều phẳng,
         đơn sắc xám, không khoanh nền màu nào (màu chỉ xuất hiện ở mục đang
         active, xem .nav-group.active-context bên dưới) - ưu tiên khớp ảnh
         tham khảo hơn yêu cầu "đẹp hơn" trước đó. Giữ nguyên className
         "tone-" cộng tên tone trên icon (vô hại, không còn style) để không
         phải đổi chữ ký renderGroup/GROUP_TONES đang dùng chung với /modules. */
      .workspace-app .nav-group-icon.tone-brand,.workspace-app .nav-group-icon.tone-info,.workspace-app .nav-group-icon.tone-success,.workspace-app .nav-group-icon.tone-warning{background:transparent;color:#64748b}
      .workspace-app .nav-group{margin:6px 0}
      .workspace-app .nav-group-header{display:flex;align-items:center;gap:11px;width:100%;border-radius:10px;margin:3px 10px;padding:11px 12px;border:1px solid transparent;background:transparent;text-align:left;transition:background .14s,color .14s}
      .workspace-app .nav-group-header:hover{background:#f8fafc;border-color:#eef2f7}
      .workspace-app .nav-group.expanded>.nav-group-header{background:#f8fafc}
      .workspace-app .nav-group.active-context>.nav-group-header{background:#eef2ff}
      .workspace-app .nav-group.active-context>.nav-group-header .nav-group-icon{color:#1d4ed8!important}
      .workspace-app .nav-group-chevron{flex:0 0 auto;color:#94a3b8;transform:rotate(-90deg);transition:transform .16s}
      .workspace-app .nav-group-chevron.expanded{transform:rotate(0deg)}
      .workspace-app .nav-group-children{display:flex;flex-direction:column;padding-bottom:4px}
      .workspace-app .nav-group-flyout{display:none}
      .workspace-app .nav-group-flyout-title{padding:6px 10px 8px;font-size:11px;font-weight:700;letter-spacing:.06em;color:#94a3b8;text-transform:uppercase}
      .workspace-app .nav-child-link{margin:1px 10px 1px 26px;padding:7px 10px}
      .workspace-app .sidebar.collapsed .nav-group-flyout .nav-child-link{margin:1px 4px}
      /* Level-1 (group header / single-child promoted link) vs Level-2 (child)
         must read as unmistakably different weights - bold uppercase navy vs
         smaller/lighter-weight (but same navy, not a separate lighter-blue
         tint - the case+weight contrast alone is enough) sentence-case navy.
         Several legacy theme files apply "!important" color
         overrides to the shared .nav-link class (which .nav-child-link and
         .nav-group-link both also carry, for their :active styling). Against
         a competing "!important" rule, specificity alone never wins - only
         "!important" beats "!important" (then specificity, then source order)
         - so every declaration here needs BOTH the .workspace-app.workspace-app
         specificity-double AND its own "!important" to be unconditionally safe.

         The same collision also hits layout, not just color: qms-enterprise-
         redesign.css has its own "!important" .nav-link{margin:2px 6px} and
         generic .nav-icon{width:27px;height:27px} rules. Without a matching
         "!important" override here, EVERY promoted single-child link (EMR;
         Cấu hình hệ thống) and every real child link silently loses its
         intended margin/icon-size - which is exactly why EMR read as visually
         indistinguishable from a child row: neither the wider group-link
         margin nor the smaller child-icon size was ever actually applied. */
      /* 2026-11-14: màu chữ nav (trước là navy #1d4ed8 cho mọi cấp, theo yêu
         cầu tường minh cũ "cùng 1 hue, phân biệt cấp bằng weight/size") đổi
         thành xám trung tính (#475569, trùng màu .nav-link mặc định) - đối
         chiếu trực tiếp ảnh tham khảo Oryvia, chữ nav không active là xám,
         chỉ mục đang active mới có màu - cùng quyết định với việc bỏ icon
         màu theo tone ở trên, người dùng đã xác nhận đổi hướng. */
      .workspace-app.workspace-app .nav-group-header,.workspace-app.workspace-app .nav-group-label{color:#475569!important;font-weight:500!important;font-size:14px!important;letter-spacing:.01em}
      .workspace-app.workspace-app .nav-group.active-context>.nav-group-header,.workspace-app.workspace-app .nav-group.active-context>.nav-group-header .nav-group-label{color:#172554!important}
      .workspace-app.workspace-app .nav-group-link{color:#475569!important;font-weight:500!important;font-size:14px!important;margin:6px 10px!important}
      /* brand-overrides.css's generic .nav-link-label{overflow:hidden;
         text-overflow:ellipsis;white-space:nowrap} truncates a promoted
         single-child group's label the same as a real (level-2) child link -
         but a promoted link reads as a Level-1 item and should wrap onto a
         second line instead, exactly like a real multi-child .nav-group-label
         already does (it was never given that nowrap/ellipsis rule). Long
         Vietnamese labels (THEO DÕI HÀNH NGHỀ, MUA SẮM & SỬA CHỮA, CẤU HÌNH
         HỆ THỐNG) were silently losing their tail behind "..." until this. */
      .workspace-app.workspace-app .nav-group-link .nav-link-label{color:inherit!important;font-weight:inherit!important;font-size:inherit!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.25!important}
      .workspace-app.workspace-app .nav-group-link.active,.workspace-app.workspace-app .nav-group-link.active .nav-link-label{background:#eef2ff!important;color:#172554!important}
      /* final-visual-lock.css (loaded last) sets a blanket
         .nav-link.active svg{color:#ffffff!important} for its own solid-blue
         active background - but .nav-group-link.active here uses a near-white
         indigo tint instead, so that white icon silently disappears into it.
         Real bug reported from a screenshot: the active item in the collapsed
         rail showed a colored pill with no visible icon at all. .nav-child-link
         already has its own active-icon override (line below); the promoted
         single-child link never did. */
      .workspace-app.workspace-app .nav-group-link.active .nav-icon,.workspace-app.workspace-app .nav-group-link.active svg{color:#172554!important}
      .workspace-app.workspace-app .nav-child-link,.workspace-app.workspace-app .nav-child-link .nav-link-label{color:#475569!important;font-weight:400!important;font-size:12px!important}
      .workspace-app.workspace-app .nav-child-link .nav-link-label{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.3}
      .workspace-app.workspace-app .nav-child-link{margin:1px 10px 1px 26px!important}
      /* The collapsed-rail flyout popover is a small floating popup, not the
         full sidebar list - its child links intentionally use a flat, compact
         margin (no 26px indent, there is no parent row to indent under
         inside the popover). This needs its own !important + higher
         specificity, or the generic 26px-indent rule above (now !important
         to survive qms-enterprise-redesign.css) would leak into it too. */
      .workspace-app.workspace-app .sidebar.collapsed .nav-group-flyout .nav-child-link{margin:1px 4px!important}
      .workspace-app.workspace-app .nav-child-link .nav-icon{color:#475569!important;width:20px!important;height:20px!important;flex:0 0 20px!important}
      .workspace-app.workspace-app .nav-child-link:hover,.workspace-app.workspace-app .nav-child-link:hover .nav-link-label{color:#172554!important}
      .workspace-app.workspace-app .nav-child-link.active,.workspace-app.workspace-app .nav-child-link.active .nav-link-label{background:#EEF2FF!important;color:#172554!important;font-weight:700!important}
      /* Same white-icon-on-light-background bug as nav-group-link.active
         above: qms-enterprise-redesign.css / qarica-design-system.css /
         final-visual-lock.css all carry a same-specificity "!important"
         .nav-link.active svg{color:...} rule (teal, dark blue, then white -
         last loaded wins), which sets the <svg>'s own color directly and so
         always beats a rule that only targets the wrapping .nav-icon span,
         no matter how specific that span rule is. Must target svg itself. */
      .workspace-app.workspace-app .nav-child-link.active .nav-icon,.workspace-app.workspace-app .nav-child-link.active svg{color:#1D4ED8!important}
      @media(max-width:860px){
        .workspace-app .nav-group-flyout{display:none!important}
        .workspace-app .nav-group-header{min-height:46px;padding:11px 12px}
        .workspace-app .nav-child-link{min-height:44px;padding:11px 10px}
      }
      .workspace-app .nav-attention-badge{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;font-size:11px;font-weight:800;line-height:1;color:#fff;flex:0 0 auto}
      .workspace-app .nav-attention-badge.warning{background:#d97706}
      .workspace-app .nav-attention-badge.urgent{background:#dc2626}
      .workspace-app .sidebar.collapsed .nav-attention-badge{position:absolute;right:5px;top:4px;min-width:16px;height:16px;padding:0 4px;font-size:9px;border:2px solid #fff}
      .workspace-app .sidebar.collapsed .nav-group-flyout .nav-attention-badge{position:static;min-width:20px;height:20px;padding:0 6px;font-size:11px;border:0}
      .workspace-app .sidebar-bottom{position:absolute;left:0;right:0;bottom:0;background:#fff}
      .workspace-app .sidebar-footer{position:static;border-top:1px solid #f1f5f9;padding:12px 14px}
      .workspace-app .nav-section-title{margin:10px 12px 2px;padding:6px 8px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#1d4ed8;background:#eef2ff;border-radius:6px}
      .workspace-app .sidebar.collapsed .nav-section-title{display:none}
      .workspace-app .nav-footer-divider{height:1px;background:#eef2f7;margin:10px 14px}
      .workspace-app .sidebar-nav{padding-bottom:110px}
      .workspace-app .scope-chip{color:#64748b;font-size:11px;margin-bottom:8px}
      .workspace-app .sidebar-collapse-text{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:#64748b;font-size:13px;font-weight:700;padding:6px 4px;cursor:pointer;border-radius:8px}
      .workspace-app .sidebar-collapse-text:hover{background:#f8fafc;color:#0f172a}
      .workspace-app .workspace-strip{background:#fff;border-bottom:1px solid #e5eaf2}
      .workspace-app .workspace-tab{border-radius:10px;color:#64748b}
      .workspace-app .workspace-tab.active{background:#EEF2FF;color:#172554}
      @media(max-width:760px){
        .workspace-app .topbar,.workspace-app .main-shell.sidebar-collapsed .topbar{left:0!important;right:0!important;width:auto!important}
        .workspace-app{padding-top:0!important;margin-top:0!important}
        .workspace-app .main-shell{padding-top:64px!important;margin-top:0!important}
        .workspace-app .topbar{top:0!important;padding:9px 12px;gap:10px;display:flex;align-items:center;justify-content:space-between}
        .workspace-app .topbar-left{display:flex;align-items:center;flex:0 0 auto;min-width:36px}
        .workspace-app .topbar-right{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:1 1 auto;min-width:0}
        .workspace-app .topbar-right>*{flex:0 0 auto}
        .workspace-app .top-search{display:none}
        .workspace-app .mobile-brand-name{display:block!important;color:#172554!important;font-size:16px!important;font-weight:900!important;letter-spacing:.02em!important}
        .workspace-app .qarica-header-mark,.workspace-app .qarica-header-name,.workspace-app .qarica-header-divider{display:none!important}
        .workspace-app .assistant-topbar{display:none!important}
        .workspace-app .profile-copy{display:none}
      }
    `}</style>
    {navigating ? <div className="route-progress" aria-label="Đang chuyển trang"><span /></div> : null}
    <aside className={`sidebar ${mobileOpen ? "open" : ""} ${sidebarCollapsed ? "collapsed" : ""}`}>
      <div className="sidebar-brand"><div className="brand-mark"><Image src="/brand/qarica-q-xanh.svg" alt="" width={32} height={32} aria-hidden="true" /></div><div className="sidebar-brand-copy"><strong aria-label="QARICA" /><span>Quality</span></div><button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Đóng menu"><Icon name="x" /></button></div>
      <nav id="qarica-main-navigation" className="sidebar-nav" aria-label="Điều hướng chính">
        {mainNavGroups.map(renderGroup)}
        <div className="nav-footer-divider" aria-hidden="true" />
        {footerNavGroups.map(renderGroup)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-footer"><div className="scope-chip">{user.scopeTypes.includes("HOSPITAL") ? "Phạm vi: Toàn viện" : `Phạm vi: ${user.primaryDepartmentName || "Được phân công"}`}</div></div>
      </div>
    </aside>
    <button type="button" className={`sidebar-handle ${sidebarCollapsed ? "collapsed" : ""}`} onClick={toggleSidebarCollapsed} aria-label={sidebarCollapsed ? "Mở rộng menu" : "Thu gọn menu"} title={sidebarCollapsed ? "Mở rộng menu" : "Thu gọn menu"}><Icon name={sidebarCollapsed ? "panel-left-open" : "panel-left-close"} size={15} /></button>
    {mobileOpen ? <button className="sidebar-overlay" onClick={() => setMobileOpen(false)} aria-label="Đóng menu" /> : null}
    <div className={`main-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <header className="topbar qarica-topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Mở menu" aria-expanded={mobileOpen} aria-controls="qarica-main-navigation"><Icon name="menu" /></button><span className="mobile-current-page" title={pageTitle || tabsLabel || currentNavLabel}>{pageTitle || tabsLabel || currentNavLabel}</span><div className="qarica-header-brand"><Image className="qarica-header-mark" src="/brand/qarica-q-xanh.svg" alt="" width={26} height={26} aria-hidden="true" /><strong className="qarica-header-name">QARICA</strong><span className="qarica-header-divider" aria-hidden="true"/></div></div><div className="topbar-right"><GlobalSearch /><YearSelector value={year} />{canSeeMyWork ? <Link href="/tasks" prefetch={false} className="icon-button header-icon my-work-launcher" onClick={() => startNavigation("/tasks")} title={`Việc của tôi${myWorkBadgeCount ? ` · ${myWorkBadgeCount} việc cần chú ý` : ""}`} aria-label="Việc của tôi"><Icon name="inbox" size={18} />{myWorkBadgeCount ? <span className="notification-badge">{myWorkBadgeCount > 99 ? "99+" : myWorkBadgeCount}</span> : null}</Link> : null}<NotificationBell />{adminHref ? <Link href={adminHref} className="icon-button header-icon admin-launcher" onClick={() => startNavigation(adminHref)} title="Quản trị hệ thống" aria-label="Quản trị hệ thống"><Icon name="settings" size={18} /></Link> : null}<div className="profile-menu-wrap"><button className="profile-button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen}><span className="avatar">{initials}</span><span className="profile-copy"><strong>{displayName}</strong><small>{user.roleNames[0] || user.roleCodes[0] || user.primaryDepartmentName || user.email}</small></span><Icon name="chevron-down" size={16} /></button>{profileOpen ? <div className="profile-dropdown"><div className="profile-dropdown-head"><strong>{displayName}</strong><span>{user.roleNames.join(" · ") || user.roleCodes.join(" · ") || "USER"}</span></div><div className="profile-dropdown-mobile"><div className="profile-dropdown-year"><span>Năm làm việc</span><YearSelector value={year} /></div>{adminHref ? <Link href={adminHref} onClick={() => { setProfileOpen(false); startNavigation(adminHref); }}><Icon name="settings" size={17} /> Quản trị hệ thống</Link> : null}</div><button onClick={logout}><Icon name="logout" size={17} /> Đăng xuất</button></div> : null}</div></div></header>
      <main className="content">{tabSlot && tabsWanted ? null : sectionTabs}{children}{tabSlot && tabsWanted && sectionTabs ? createPortal(sectionTabs, tabSlot) : null}</main>
    </div>
  </div>;
}
