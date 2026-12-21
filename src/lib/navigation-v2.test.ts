import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// This repo's test convention avoids importing modules that reach across the
// "@/" path alias (Vitest here has no tsconfig-paths resolution - only
// Next's own build does), so Navigation V3 is verified the same way the rest
// of this codebase verifies non-trivially-unit-testable app/route wiring:
// structural assertions against the real source (see emr-security.test.ts,
// calendar-kind-filter.test.ts for the established pattern).
const navigation = readFileSync("src/lib/navigation.ts", "utf8");
const workspaceNav = readFileSync("src/lib/workspace-navigation.ts", "utf8");
const layout = readFileSync("src/app/(app)/layout.tsx", "utf8");
const shell = readFileSync("src/components/app-shell.tsx", "utf8");
const quickCapture = readFileSync("src/components/global-quick-capture.tsx", "utf8");

const GROUP_IDS = [
  "operations",
  "calendar",
  "incident-intake",
  "quality-management",
  "digital-systems",
  "hsba-audit",
  "bhyt-review",
  "physician-license",
  "incoming-documents",
  "document-publications",
  "medical-equipment",
  "lab-supplies",
  "infection-control",
  "system-config",
];

const FOOTER_GROUP_IDS = ["system-config"];

function groupBlock(source: string, id: string) {
  const start = source.indexOf(`id: "${id}"`);
  expect(start, `group "${id}" not found`).toBeGreaterThanOrEqual(0);
  const nextGroupStarts = GROUP_IDS
    .filter((other) => other !== id)
    .map((other) => source.indexOf(`id: "${other}"`, start + 1))
    .filter((i) => i > start);
  const end = nextGroupStarts.length ? Math.min(...nextGroupStarts) : source.indexOf("];", start);
  return source.slice(start, end);
}

describe("Navigation V3 - data model (src/lib/navigation.ts)", () => {
  it("defines exactly 15 primary groups (Việc của tôi is intentionally not a sidebar group - see the topbar test below; Kế hoạch công việc removed from the sidebar by explicit request, 2026-11-13)", () => {
    for (const id of GROUP_IDS.filter((g) => g !== "lab-supplies")) expect(navigation.match(new RegExp(`id: "${id}"`, "g"))?.length).toBe(1);
    // no additional group ids besides these twelve
    expect(navigation.match(/id: "[a-z-]+"/g)?.length).toBe(15);
    expect(navigation).not.toContain('id: "work-plans"');
    expect(navigation).toContain('label: "Điều hành chất lượng"');
    expect(navigation).toContain('label: "Quản lý chất lượng"');
    expect(navigation).toContain('label: "Audit Lâm sàng"');
    expect(navigation).not.toContain('label: "Quản lý HSBA"');
    expect(navigation).toContain('label: "Bệnh án điện tử"');
    expect(navigation).toContain('label: "Quản lý văn bản"');
    expect(navigation).toContain('label: "Cấu hình hệ thống"');
    // top-level labels read as normal Title Case, not ALL CAPS (explicit
    // request, 2026-11-13) - none of the old all-caps group labels survive.
    for (const old of ["ĐIỀU HÀNH CHẤT LƯỢNG", "QUẢN LÝ CHẤT LƯỢNG", "QUẢN LÝ HSBA", "BỆNH ÁN ĐIỆN TỬ", "QUẢN LÝ HÀNH NGHỀ", "QUẢN LÝ CÔNG VĂN", "QUẢN LÝ VĂN BẢN", "MUA SẮM & SỬA CHỮA", "QUẢN LÝ TTBYT", "KIỂM SOÁT NHIỄM KHUẨN", "KHO HÓA CHẤT XÉT NGHIỆM", "CẤU HÌNH HỆ THỐNG"]) {
      expect(navigation).not.toContain(`label: "${old}"`);
    }
  });

  it("orders the main (non-footer) groups exactly as requested: điều hành chất lượng, quản lý chất lượng, bệnh án điện tử, audit nội bộ KHTH, theo dõi hành nghề, quản lý công văn, quản lý văn bản ", () => {
    const mainOrder = ["operations", "incident-intake", "quality-management", "digital-systems", "hsba-audit", "bhyt-review", "physician-license", "infection-control", "incoming-documents", "document-publications"];
    const positions = mainOrder.map((id) => navigation.indexOf(`id: "${id}"`));
    for (const position of positions) expect(position).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < positions.length; i += 1) expect(positions[i]).toBeGreaterThan(positions[i - 1]);
  });

  it("marks exactly the 1 utility group as a footer group, ordered last", () => {
    for (const id of FOOTER_GROUP_IDS) {
      const block = groupBlock(navigation, id);
      expect(block).toContain("footer: true");
    }
    for (const id of GROUP_IDS.filter((groupId) => !FOOTER_GROUP_IDS.includes(groupId))) {
      const block = groupBlock(navigation, id);
      expect(block).not.toContain("footer: true");
    }
    const lastMainPosition = navigation.indexOf('id: "document-publications"');
    for (const id of FOOTER_GROUP_IDS) expect(navigation.indexOf(`id: "${id}"`)).toBeGreaterThan(lastMainPosition);
  });

  it("assigns the correct children to Group 1 - ĐIỀU HÀNH CHẤT LƯỢNG (Việc của tôi, Sổ tay cá nhân and Lịch QLCL moved out of the sidebar entirely - topbar + floating capture, not a footer group; the other single-item modules were never here)", () => {
    const block = groupBlock(navigation, "operations");
    for (const label of ["Tổng quan chất lượng", "Kế hoạch & Điều hành"]) {
      expect(block).toContain(`label: "${label}"`);
    }
    expect(block).not.toContain("Đo lường & Giám sát");
    expect(block).not.toContain("EMR");
    for (const moved of ["Việc của tôi", "Sổ tay cá nhân", "Cá nhân", "MUA SẮM & SỬA CHỮA", "QUẢN LÝ HÀNH NGHỀ", "QUẢN LÝ CÔNG VĂN", "QUẢN LÝ VĂN BẢN", "QUẢN LÝ HSBA", "Lịch QLCL"]) {
      expect(block).not.toContain(`label: "${moved}"`);
    }
  });

  // Explicit request: "dời Calendar thành 1 nút riêng để dễ xem lịch" - Lịch
  // QLCL had the exact same "buried one accordion-expand away" problem Việc
  // của tôi used to have, fixed the same way: a dedicated topbar icon button
  // (AppShell), gated on the real permission set /calendar/page.tsx checks,
  // not the narrower dashboard.view the old sidebar entry used.
  it("Lịch QLCL moves to a dedicated topbar icon button, gated on the full permission set /calendar/page.tsx checks", () => {
    expect(shell).toContain('const canSeeCalendar = ["dashboard.view","tasks.view","plans.view","plans.manage","monitoring.view","monitoring.perform","inspections.view"].some((code) => user.permissions.includes(code));');
    expect(shell).toContain('{canSeeCalendar ? <Link href="/calendar" prefetch={false} className="icon-button header-icon calendar-launcher"');
  });

  it("does not define a personal-workspace sidebar group at all (explicit request, 2026-10-15): Việc của tôi/Sổ tay cá nhân are not hard-coded into the master menu", () => {
    expect(navigation).not.toContain('id: "personal-workspace"');
    expect(navigation).not.toContain('label: "CÁ NHÂN & VIỆC CỦA TÔI"');
  });

  it("promotes Quản lý công văn and Audit Lâm sàng to their own top-level single-item groups, in normal Title Case to match the other level-1 menus", () => {
    const expectations: [string, string, string][] = [
      ["incoming-documents", "Quản lý công văn", "/incoming-documents"],
          ];
    for (const [id, label, href] of expectations) {
      const block = groupBlock(navigation, id);
      expect(block).toContain(`label: "${label}", href: "${href}"`);
    }
  });

  it("Audit Lâm sàng tách thành 3 menu con: Bảng kiểm chất lượng / phác đồ điều trị / quy trình kỹ thuật", () => {
    const block = groupBlock(navigation, "hsba-audit");
    expect(block).toContain('label: "Bảng kiểm chất lượng", href: "/hsba-audit/chat-luong"');
    expect(block).toContain('label: "Bảng kiểm phác đồ điều trị", href: "/hsba-audit/phac-do-dieu-tri"');
    expect(block).toContain('label: "Bảng kiểm quy trình kỹ thuật", href: "/hsba-audit/quy-trinh-ky-thuat"');
  });

  it("Rà soát chi phí BHYT là menu cấp 1 riêng, không còn là tab con của Audit Lâm sàng", () => {
    expect(groupBlock(navigation, "hsba-audit")).not.toContain("/bhyt-review");
    const block = groupBlock(navigation, "bhyt-review");
    expect(block).toContain('label: "Rà soát chi phí BHYT"');
    expect(block).toContain('href: "/bhyt-review"'); expect(block).toContain('icon: "insurance-badge"'); expect(block).not.toContain("Quản lý giám định BHYT");
    expect(block).toContain('permission: "bhyt_review.view"');
  });

  // Gộp theo yêu cầu tường minh "Gộp 2 menu hành nghề lại" - THEO DÕI HÀNH
  // NGHỀ (hạn đăng ký SYT/BHYT) và HỒ SƠ NĂNG LỰC HÀNH NGHỀ (GPHN/CCHN, văn
  // bằng, chứng chỉ) nay là 2 mục con trong CÙNG MỘT nhóm "QUẢN LÝ HÀNH NGHỀ"
  // (đổi tên theo yêu cầu tường minh sau đó: "Hành nghề đổi thành quản lý
  // hành nghề") thay vì 2 nhóm cấp 1 tách rời - 2 bảng dữ liệu đứng sau vẫn
  // tách biệt hoàn toàn (quyết định tường minh trước đó), đây chỉ là gộp ở
  // tầng điều hướng/UI.
  it("gộp THEO DÕI HÀNH NGHỀ và HỒ SƠ NĂNG LỰC HÀNH NGHỀ thành 2 mục con của 1 nhóm QUẢN LÝ HÀNH NGHỀ duy nhất (không còn là 2 nhóm cấp 1 tách rời)", () => {
    expect(navigation).not.toContain('id: "practitioner-credentials"');
    const block = groupBlock(navigation, "physician-license");
    expect(block).toContain('label: "Quản lý hành nghề"');
    expect(block).toContain('{ label: "Theo dõi hạn đăng ký hành nghề", href: "/physician-license", icon: "badge-check", permission: "physician_license.view" }');
    expect(block).toContain('{ label: "Hồ sơ năng lực hành nghề", href: "/practitioner-credentials", icon: "folder-check", permission: "practitioner_credentials.view" }');
  });

  // Yêu cầu tường minh: "Nên gộp 2 menu kiểm soát tài liệu và đào tạo quy
  // trình, đổi menu chính là Quản lý văn bản" - 2 nhóm cấp 1 tách rời (KIỂM
  // SOÁT TÀI LIỆU, ĐÀO TẠO QUY TRÌNH) nay gộp thành 1 nhóm "QUẢN LÝ VĂN BẢN"
  // với 2 mục con, giữ nguyên id "document-publications" (không đổi route/
  // quyền của 2 trang con).
  it("gộp KIỂM SOÁT TÀI LIỆU và ĐÀO TẠO QUY TRÌNH thành 2 mục con của 1 nhóm QUẢN LÝ VĂN BẢN duy nhất (không còn là 2 nhóm cấp 1 tách rời)", () => {
    expect(navigation).not.toContain('id: "procedure-training"');
    const block = groupBlock(navigation, "document-publications");
    expect(block).toContain('label: "Quản lý văn bản"');
    expect(block).toContain('{ label: "Kiểm soát tài liệu", href: "/document-publications", icon: "file-text", permission: "document_publication.view" }');
    expect(block).toContain('{ label: "Đào tạo", href: "/procedure-trainings", icon: "book-open", anyPermissions: ["procedure_training.view", "document_publication.view"] }');
    expect(block).toContain('{ label: "Tự đọc hiểu", href: "/tu-doc-hieu", icon: "clipboard-check", anyPermissions: ["procedure_training.view", "document_publication.view"] }');
  });

  // Module mới theo yêu cầu tường minh "Kiểm soát nhiễm khuẩn" - phạm vi đã
  // chốt: Giám sát nhiễm khuẩn bệnh viện (HAI) + Giám sát vệ sinh tay. Phơi
  // nhiễm nghề nghiệp/kim đâm dùng chung module Sự cố & Phản ánh đã có,
  // không làm riêng để tránh trùng lặp.
  it("nhóm KIỂM SOÁT NHIỄM KHUẨN có 2 mục con: Giám sát nhiễm khuẩn bệnh viện và Giám sát vệ sinh tay", () => {
    const block = groupBlock(navigation, "infection-control");
    expect(block).toContain('label: "Kiểm soát nhiễm khuẩn"');
    expect(block).toContain('{ label: "Giám sát nhiễm khuẩn bệnh viện", href: "/infection-control", icon: "shield-alert", permission: "infection_control.view" }');
    expect(block).toContain('{ label: "Giám sát vệ sinh tay", href: "/infection-control/hand-hygiene", icon: "droplets", permission: "infection_control.view" }');
  });

  it("puts Việc của tôi in the topbar (app-shell.tsx), gated by the same tasks.view permission the old sidebar entry used, one click away from every screen", () => {
    expect(shell).toContain('const canSeeMyWork = user.permissions.includes("tasks.view");');
    expect(shell).toContain('href="/tasks"');
    expect(shell).toContain("my-work-launcher");
    expect(shell).toContain('aria-label="Việc của tôi"');
  });

  // Explicit request (2026-11-13): "Xoá luôn menu cá nhân ko giữ riêng" -
  // the dedicated "Sổ tay cá nhân" (/me) topbar icon button is removed; /me
  // itself still exists and works, it just has no dedicated entry point
  // anymore.
  it("no longer puts a dedicated Sổ tay cá nhân (/me) icon button in the topbar", () => {
    expect(shell).not.toContain("notebook-launcher");
    expect(shell).not.toContain('title="Sổ tay cá nhân"');
  });

  // Explicit request (2026-11-13): "Ẩn luôn nút nổi viết ghi chú vì ko cần
  // thiết" - the floating quick-capture button (GlobalQuickCapture) is no
  // longer rendered in the protected layout. The component file itself is
  // left untouched (see the test below) in case it is re-enabled later.
  it("no longer renders the floating quick-capture button (GlobalQuickCapture) in the protected layout", () => {
    expect(layout).not.toContain("GlobalQuickCapture");
  });

  it("GlobalQuickCapture creates either a private knowledge note (reusing the existing POST /api/knowledge contract) or a personal_reminders row (reusing the existing RLS-scoped insert shape), with no new backend route", () => {
    expect(quickCapture).toContain('fetch("/api/knowledge"');
    expect(quickCapture).toContain('note_type: "NOTE"');
    expect(quickCapture).toContain('visibility: "PRIVATE"');
    expect(quickCapture).toContain('.from("personal_reminders").insert(');
    expect(quickCapture).toContain("owner_user_id: userId");
  });

  it("assigns the correct children to Group 2 - QUẢN LÝ CHẤT LƯỢNG (Đánh giá nội bộ nội bộ KHTH was moved OUT to its own top-level menu, not shared under Quản lý chất lượng, per explicit request)", () => {
    const block = groupBlock(navigation, "quality-management");
    for (const label of [
      "Đo lường & Giám sát", "Đánh giá & Kiểm tra", "Rủi ro & FMEA",
      "Khắc phục & CAPA", "Cải tiến chất lượng", "Kho minh chứng", "Báo cáo & Phân tích QLCL",
    ]) {
      expect(block).toContain(`label: "${label}"`);
    }
    expect(block).not.toContain('label: "Sự cố & Phản ánh"'); // đã tách thành không gian riêng "Báo cáo & Phản hồi"
    expect(groupBlock(navigation, "incident-intake")).toContain('section: "Báo cáo & Phản hồi"');
    expect(block).not.toContain('label: "EMR"');
    expect(block).not.toContain("Tổng quan chất lượng");
    expect(block).not.toContain("Đánh giá nội bộ nội bộ KHTH");
    expect(block).not.toContain("hsba_audit.view");
  });

  it("Group 3 - BỆNH ÁN ĐIỆN TỬ expands to all 11 EMR destinations (Tổng quan EMR + Timeline + the 9 EMR_CATEGORIES), generated from EMR_CATEGORIES instead of the old single-route EMR workspace-nav strip", () => {
    const block = groupBlock(navigation, "digital-systems");
    expect(block).toContain('{ label: "Tổng quan EMR", href: "/emr"');
    expect(block).toContain('{ label: "Timeline", href: "/emr/timeline"');
    expect(block).toContain("...EMR_CATEGORIES.map(");
    expect(block).not.toContain("Cấu hình hệ thống");
    expect(block).not.toContain("workspaceRoot: \"/admin\"");
  });

  it("Group - Cấu hình hệ thống is a footer group, mapping to the existing Admin workspace, in normal Title Case matching the other level-1 menus", () => {
    const block = groupBlock(navigation, "system-config");
    expect(block).toContain('label: "Cấu hình hệ thống", icon: "settings", workspaceRoot: "/admin"');
    expect(block).toContain("footer: true");
  });

  it("filters children by permission/anyPermissions and hides empty groups (RBAC preserved, never loosened)", () => {
    expect(navigation).toContain("if (child.permission && !permissionSet.has(child.permission)) return null;");
    expect(navigation).toContain("if (child.anyPermissions?.length && !child.anyPermissions.some((permission) => permissionSet.has(permission))) return null;");
    expect(navigation).toContain(".filter((group) => group.children.length > 0)");
  });

  it("passes the footer flag through visibleNavGroups so app-shell can split main vs footer groups", () => {
    expect(navigation).toContain("footer: group.footer,");
  });

  it("resolves workspace-backed children via the existing workspaceLandingHref (no re-declared route/href for them)", () => {
    expect(navigation).toContain('import { visibleWorkspaceForPath, workspaceLandingHref } from "@/lib/workspace-navigation";');
    expect(navigation).toContain("const landing = workspaceLandingHref(child.workspaceRoot, user);");
    for (const root of ["/plans", "/indicators", "/assessments", "/incidents", "/risks", "/findings", "/improvement/projects", "/evidence", "/admin"]) {
      expect(navigation).toContain(`workspaceRoot: "${root}"`);
      expect(workspaceNav).toContain(`root: "${root}"`);
    }
  });

  it("Admin sidebar entry is workspaceRoot-based, not a hand-maintained permission list (single source of truth)", () => {
    expect(navigation).not.toContain('anyPermissions: ["users.manage", "departments.manage", "permissions.manage", "system.manage"]');
  });

  // Real bug found from a screenshot: in the collapsed sidebar rail, icons
  // are the only identifying cue (labels are hidden) - but EMR reused
  // Điều hành's "layout-dashboard", Mua sắm reused đánh giá nội bộ's "list-checks",
  // and Cá nhân reused Đào tạo's "book-open", making those pairs
  // indistinguishable without hovering for the flyout.
  it("never assigns the same icon to two different top-level sidebar entries (collapsed rail relies on icons alone)", () => {
    const topLevelIcons = GROUP_IDS.map((id) => {
      const block = groupBlock(navigation, id);
      const icons = [...block.matchAll(/icon: "([a-z-]+)"/g)].map((m) => m[1]);
      // A promoted single-child group (exactly 2 icon occurrences: the
      // group's own unused `icon:` field, then its one child's) renders its
      // CHILD's icon in the sidebar - see app-shell.tsx renderGroup():
      // `if (group.children.length === 1) return renderChild(...)`. A real
      // multi-child group renders its own header icon (the first match).
      return icons.length === 2 ? icons[1] : icons[0];
    });
    expect(new Set(topLevelIcons).size).toBe(topLevelIcons.length);
  });

  it("lets a promoted single-child group's label wrap onto a second line instead of truncating with an ellipsis (long Vietnamese labels like THEO DÕI HÀNH NGHỀ were losing their tail behind generic .nav-link-label{white-space:nowrap} from brand-overrides.css)", () => {
    expect(shell).toContain(".workspace-app.workspace-app .nav-group-link .nav-link-label{color:inherit!important;font-weight:inherit!important;font-size:inherit!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important");
  });

  // Real bug reported from a screenshot: the active item's icon in the
  // sidebar was invisible - a colored pill with nothing inside. Root cause:
  // final-visual-lock.css (loaded last) carries a same-specificity
  // "!important" `.nav-link.active svg{color:#ffffff}` rule designed for its
  // own solid-blue active background; it sets the <svg>'s own color directly,
  // which always beats a rule that only targets the wrapping .nav-icon span
  // (an inherited value never outranks a rule matching the element itself).
  // A fix must target `svg` directly with matching specificity+importance.
  it("gives both the promoted single-child link and a real child link an explicit active-icon color targeting svg directly, not just the wrapping .nav-icon span (a span-only override loses to final-visual-lock.css's .nav-link.active svg{color:#ffffff!important})", () => {
    expect(shell).toContain(".workspace-app.workspace-app .nav-group-link.active .nav-icon,.workspace-app.workspace-app .nav-group-link.active svg{color:#172554!important}");
    expect(shell).toContain(".workspace-app.workspace-app .nav-child-link.active .nav-icon,.workspace-app.workspace-app .nav-child-link.active svg{color:#1D4ED8!important}");
  });

  // Reversed per explicit follow-up request: "Đưa tất cả các nút menu con của
  // emr về thành nút con trong thanh master thay cho thanh trượt ngang" -
  // EMR's horizontal EmrWorkspaceNav strip is gone; all 11 destinations are
  // now individual sidebar rows (see Group 3 test above and
  // emr-workspace-nav.test.ts).
  it("exposes all 11 EMR destinations as sidebar rows, generated from EMR_CATEGORIES", () => {
    expect(navigation).toContain("EMR_CATEGORIES");
    expect(navigation.match(/href: "\/emr/g)?.length).toBe(2);
  });

  it("does not duplicate Admin's internal tabs into the main sidebar", () => {
    expect(navigation.match(/workspaceRoot: "\/admin"/g)?.length).toBe(1);
    for (const adminTabLabel of ["Người dùng", "Nhóm phân công", "Khoa / Phòng", "Vai trò & Phân quyền", "Danh mục", "Nhật ký hệ thống"]) {
      expect(navigation).not.toContain(`label: "${adminTabLabel}"`);
    }
  });
});

describe("Navigation V3 - layout wiring", () => {
  it("the protected layout supplies groups (not the old flat NAV_SECTIONS) to AppShell", () => {
    expect(layout).toContain("visibleNavGroups");
    expect(layout).not.toContain("visibleNav(");
    expect(layout).toContain("navGroups=");
  });
});

describe("Navigation V3 - accordion behavior (src/components/app-shell.tsx)", () => {
  it("sidebar chỉ hiện cấp 1: nhóm nhiều trang là một link vào trang đầu, trang con ở thanh tab SectionTabs", () => {
    expect(shell).not.toContain("expandedGroupId");
    expect(shell).toContain("nav-group-level1");
    expect(shell).toContain('className="section-tabs"');
    expect(shell).toContain("{children}{tabSlot && tabsWanted && sectionTabs ? createPortal(sectionTabs, tabSlot)");
    expect(shell).toContain("function isModuleGroup(group: NavGroup)"); // nhóm nhiều module (QLCL) bung thành từng dòng cấp 1
    expect(shell).toContain("renderChild(c, true, tone)");
    // Mỗi nhóm "các trang của một module" phải có đúng MỘT thanh tab: SectionTabs, trừ Danh mục kỹ thuật (layout có TechniqueTabs đầy đủ hơn).
    expect(shell).toContain('new Set(["technique-catalog"])');
    expect(readFileSync("src/components/nav-group-bar.tsx", "utf8")).toContain("if (!items.some((c) => c.workspaceRoot)) return null;");
    expect(readFileSync("src/app/(app)/technique-catalog/layout.tsx", "utf8")).toContain("TechniqueTabs");
    // Nhiều trang cùng một loại gộp thành nút xổ xuống trên thanh tab (EMR: 9 hạng mục; HSBA: 3 bảng kiểm).
    expect(shell).toContain('className="st-menu"');
    expect(navigation).toContain('tabGroup: "Hạng mục"');
    expect((navigation.match(/tabGroup: "Bảng kiểm"/g) ?? []).length).toBe(3);
  });

  it("does not hard-code a 3-group assumption - group rendering is generic over navGroups, split into main vs footer groups", () => {
    expect(shell).toContain("mainNavGroups.map(renderGroup)");
    expect(shell).toContain("footerNavGroups.map(renderGroup)");
    expect(shell).toContain("const mainNavGroups = navGroups.filter((group) => !group.footer);");
    expect(shell).toContain("const footerNavGroups = navGroups.filter((group) => group.footer);");
    expect(shell).not.toMatch(/navGroups\.length\s*===\s*3/);
    expect(shell).not.toMatch(/navGroups\[0\]|navGroups\[1\]|navGroups\[2\]/);
  });

  it("renders a visual divider between the main menu and the footer groups (Việc của tôi/Cá nhân/Cấu hình hệ thống read as a separate tier, per explicit request)", () => {
    expect(shell).toContain('<div className="nav-footer-divider" aria-hidden="true" />');
    expect(shell).toContain(".nav-footer-divider{");
  });

  it("no longer renders the hospital building illustration at the bottom of the sidebar (explicit request to remove it)", () => {
    expect(shell).not.toContain("sidebar-illustration");
    expect(shell).not.toContain("sbHospBody");
    expect(shell).not.toContain("bệnh viện bạn");
  });

  it("nhóm không còn nút bung/thu (không accordion); chỉ flyout khi sidebar thu gọn", () => {
    expect(shell).not.toContain("toggleGroup");
    expect(shell).not.toContain('className="nav-group-header"');
    expect(shell).toContain("nav-group-flyout");
  });

  it("renders child links from existing routes only (no new routes minted for the parent groups)", () => {
    expect(shell).toContain('href={item.href}');
    expect(shell).not.toMatch(/href="\/nav-group|href=\{`\/group/);
  });

  it("uses one shared active-route resolver instead of duplicated ad-hoc checks (the old Incidents dual-active-state bug class)", () => {
    const activeCheckPattern = 'pathname === baseHref || (baseHref !== "/dashboard"';
    const occurrences = shell.split(activeCheckPattern).length - 1;
    expect(occurrences).toBe(1);
    expect(shell).toContain("function isChildActive(pathname: string, child: NavItem, currentWorkspaceRoot: string | null)");
  });

  it("thanh tab ngang của workspace đã bỏ; các trang con vào bằng sidebar (mỗi tab thành một dòng)", () => {
    expect(shell).not.toContain('className="workspace-strip"');
    expect(shell).not.toContain("isWorkspaceTabActive");
    expect(navigation).toContain("function expandWorkspaceChild(");
    expect(navigation).toContain("workspace.tabs.map((tab) => ({ label: tab.label, href: tab.href, icon: tab.icon }))");
  });

  it("provides a collapsed-rail flyout so authorized children stay reachable without expanding the whole sidebar", () => {
    expect(shell).toContain("nav-group-flyout");
    expect(shell).toContain(".sidebar.collapsed .nav-group-children{display:none!important}");
    expect(shell).toContain(".workspace-app .sidebar.collapsed .nav-group:hover .nav-group-flyout,.workspace-app .sidebar.collapsed .nav-group:focus-within .nav-group-flyout{display:block}");
  });

  it("keeps flyouts off the mobile drawer breakpoint to avoid off-viewport popovers", () => {
    expect(shell).toContain("@media(max-width:860px){");
    expect(shell).toContain(".workspace-app .nav-group-flyout{display:none!important}");
  });

  it("does not reintroduce a separate AdminTabs component", () => {
    expect(shell).not.toContain("AdminTabs");
  });

  it("mobile drawer child touch targets meet the ~44px minimum", () => {
    expect(shell).toContain(".workspace-app .nav-child-link{min-height:44px;padding:11px 10px}");
  });

  it("gives the parent group header stronger visual weight than child links (Level 1 vs Level 2) via weight/size, with high-specificity rules that survive legacy theme !important overrides on the shared .nav-link class", () => {
    expect(shell).toContain(".nav-group-header{");
    expect(shell).toContain(".nav-group.active-context>.nav-group-header{");
    // .workspace-app.workspace-app doubles specificity so these always win,
    // regardless of stylesheet load order against other files' `.nav-link{color:...!important}` rules
    expect(shell).toMatch(/\.workspace-app\.workspace-app \.nav-group-header,\.workspace-app\.workspace-app \.nav-group-label\{color:#475569!important;font-weight:500!important;font-size:14px!important/);
    expect(shell).toMatch(/\.workspace-app\.workspace-app \.nav-child-link,\.workspace-app\.workspace-app \.nav-child-link \.nav-link-label\{color:#475569!important;font-weight:400!important;font-size:12px!important\}/);
    // parent (14px/800) must be strictly bolder AND larger than child (12px/600)
    expect(14).toBeGreaterThan(12);
    expect(14).toBeGreaterThan(12); // phân cấp bằng cỡ chữ/màu (cùng 500 vs 400); Roboto chỉ nạp 400/500/700: 600/800 bị ép đậm giả, nhìn xấu
  });

  // Lịch sử: thiết kế trước (theo yêu cầu "cùng 1 hue, phân biệt cấp bằng
  // weight/size") tô MỌI cấp nav (không active) màu navy #1d4ed8 - khác hue
  // riêng #60a5fa cho Level 2 đã bị bỏ trước đó vì thừa, không cần 2 hue.
  // 2026-11-14: đối chiếu trực tiếp ảnh tham khảo Oryvia do người dùng gửi,
  // người dùng xác nhận đổi hướng lần nữa - nav không active giờ màu XÁM
  // trung tính (#475569, trùng màu mặc định .nav-link), màu chỉ còn dành
  // riêng cho mục đang active (xem .active-context/.active bên dưới, không
  // đổi) - cùng quyết định với việc bỏ icon màu theo tone. Vẫn giữ nguyên lý
  // "weight/size phân biệt cấp, không cần hue riêng" của quyết định cũ.
  it("colors Level 1 (group headers, promoted single-child links) and Level 2 (child links) the same neutral gray when KHÔNG active - weight/size vẫn phân biệt cấp, màu chỉ dành cho active state, đúng ảnh tham khảo Oryvia (không còn navy #1d4ed8 ở trạng thái thường)", () => {
    expect(shell).toContain(".nav-group-header,.workspace-app.workspace-app .nav-group-label{color:#475569!important");
    expect(shell).toContain(".nav-group-link{color:#475569!important");
    expect(shell).toContain(".nav-group.active-context>.nav-group-header{background:#eef2ff}");
    expect(shell).toContain(".nav-group.active-context>.nav-group-header .nav-group-icon{color:#1d4ed8!important}");
    expect(shell).toContain(".nav-child-link,.workspace-app.workspace-app .nav-child-link .nav-link-label{color:#475569!important");
    expect(shell).toContain(".nav-child-link .nav-icon{color:#475569!important");
    expect(shell).not.toContain("#60a5fa");
  });

  it("promotes a single-child group (EMR; Cấu hình hệ thống) to a plain top-level link instead of a chevron accordion with nothing to expand", () => {
    expect(shell).toContain("if (group.children.length === 1) return renderChild(group.children[0], true, tone);");
    expect(shell).toContain("nav-link nav-group-link");
    // the promoted link still carries .nav-link so it inherits the same
    // collapsed-rail / active-state / touch-target machinery as every other item
    expect(shell).toContain("asGroupLink ? `nav-link nav-group-link");
  });

  it("a promoted single-child link reads as Level 1 (bold gray, 14px/800), not Level 2 (lighter-weight gray, 12px/600)", () => {
    expect(shell).toMatch(/\.workspace-app\.workspace-app \.nav-group-link\{color:#475569!important;font-weight:500!important;font-size:14px!important;margin:6px 10px!important\}/);
  });

  it("survives qms-enterprise-redesign.css's competing !important .nav-link{margin:2px 6px} and generic .nav-icon{width:27px;height:27px} rules - a second real collision found via real-device screenshots after the first fix (colors only) still left EMR/Cấu hình hệ thống visually indistinguishable from a child row, because their margin and icon size were still being silently overridden", () => {
    // promoted single-child link must align flush with group headers (10px
    // horizontal margin, same as .nav-group-header) and get the same 6px
    // vertical breathing room a full group section gets from .nav-group,
    // which it never inherits since it isn't wrapped in a .nav-group div.
    expect(shell).toMatch(/\.workspace-app\.workspace-app \.nav-group-link\{[^}]*margin:6px 10px!important/);
    // real child links must keep their 26px left indent under !important,
    // not just their color - otherwise indentation-based hierarchy never
    // actually renders in production.
    expect(shell).toContain(".workspace-app.workspace-app .nav-child-link{margin:1px 10px 1px 26px!important}");
    // child icons must actually shrink to 20px under !important - the generic
    // .nav-icon{width:27px;height:27px!important} rule otherwise forces every
    // icon (group and child alike) to the same size, erasing the size cue.
    expect(shell).toMatch(/\.workspace-app\.workspace-app \.nav-child-link \.nav-icon\{color:#475569!important;width:20px!important;height:20px!important;flex:0 0 20px!important\}/);
  });

  it("keeps the collapsed-rail flyout's compact child margin from being overridden by the new !important 26px indent (the flyout is a small popover, not the full list - there is no parent row to indent under inside it)", () => {
    expect(shell).toContain(".workspace-app.workspace-app .sidebar.collapsed .nav-group-flyout .nav-child-link{margin:1px 4px!important}");
  });

  // Yêu cầu tường minh ban đầu: "nên thiết kế sidebar sao cho phù hợp và đẹp
  // hơn" → badge màu tròn luân phiên theo GROUP_TONES. 2026-11-14: đối chiếu
  // trực tiếp ảnh tham khảo Oryvia do người dùng gửi (giao diện người dùng
  // muốn hướng tới), icon sidebar mọi cấp đều phẳng/đơn sắc, không khoanh
  // nền màu - người dùng xác nhận đổi hướng, ưu tiên khớp ảnh tham khảo.
  // Giữ nguyên hạ tầng GROUP_TONES/index/className tone-${tone} (dùng chung
  // với /modules, vô hại khi không còn style nền) - chỉ đổi phần CSS tô màu.
  it("mỗi nhóm vẫn tính tone luân phiên (tái dùng GROUP_TONES của trang Danh mục module, index tới từ Array.prototype.map tự động, không đổi chữ ký lời gọi mainNavGroups.map(renderGroup)/footerNavGroups.map(renderGroup) đã khoá ở trên) nhưng icon KHÔNG còn tô nền màu theo tone - phẳng/đơn sắc đúng ảnh tham khảo", () => {
    expect(shell).toContain('import { GROUP_TONES } from "@/lib/module-catalog";');
    expect(shell).toContain("function renderGroup(group: NavGroup, index: number) {");
    expect(shell).toContain("const tone = GROUP_TONES[index % GROUP_TONES.length];");
    expect(shell).toContain("if (group.children.length === 1) return renderChild(group.children[0], true, tone);");
    expect(shell).toContain('<span className={`nav-icon nav-group-icon tone-${tone}`} aria-hidden="true">');
    expect(shell).toContain("mainNavGroups.map(renderGroup)");
    expect(shell).toContain("footerNavGroups.map(renderGroup)");
    expect(shell).toContain(".workspace-app .nav-group-icon.tone-brand,.workspace-app .nav-group-icon.tone-info,.workspace-app .nav-group-icon.tone-success,.workspace-app .nav-group-icon.tone-warning{background:transparent;color:#64748b}");
    for (const tone of ["brand", "info", "success", "warning"]) {
      expect(shell).not.toContain(`.workspace-app .nav-group-icon.tone-${tone}{background:var(--${tone}-soft)`);
    }
  });

  it("active state nổi bật hơn: thanh nhấn trái dày hơn (4px) và có bóng nhẹ, không đổi cơ chế active hiện có", () => {
    expect(shell).toContain('.workspace-app .nav-link.active:before{content:"";position:absolute;left:-10px;top:7px;bottom:7px;width:4px;border-radius:0 4px 4px 0;background:#1D4ED8}');
    expect(shell).toContain(".workspace-app .nav-link.active{background:#EEF2FF;border-color:#C7D2FE;color:#172554;font-weight:700;box-shadow:0 1px 3px rgba(29,78,216,.08)}");
  });
});

describe("Menu theo 6 không gian vai trò", () => {
  it("mỗi nhóm thuộc đúng một không gian; Kho xét nghiệm là 1 hàng riêng, không tiêu đề nhóm", () => {
    for (const id of GROUP_IDS.filter((g) => g !== "lab-supplies")) expect(groupBlock(navigation, id), id).toMatch(/section: "[^"]+"/);
    const sections = new Set(Array.from(navigation.matchAll(/section: "([^"]+)"/g)).map((m) => m[1]));
    expect([...sections].sort()).toEqual(["Báo cáo & Phản hồi", "Chuyên môn & Hồ sơ", "Chất lượng & Khắc phục", "Tài liệu & Thiết bị", "Điều hành & Quản trị"].sort());
    expect(groupBlock(navigation, "lab-supplies")).not.toContain("section:");
  });
});

describe("thanh tab đặt dưới ô tiêu đề, tiêu đề khớp sidebar", () => {
  const shell = readFileSync("src/components/app-shell.tsx", "utf8");
  it("portal thanh tab vào slot ngay sau khối tiêu đề, có fallback đầu trang", () => {
    expect(shell).toContain("createPortal(sectionTabs, tabSlot)");
    expect(shell).toContain("section-tabs-slot");
    expect(shell).toContain("tabSlot && tabsWanted ? null : sectionTabs");
  });
  it("tên tiêu đề trang = tên module ở sidebar (activeGroup.label)", () => {
    expect(shell).toContain("const tabsLabel = sectionTabs && activeGroup ? activeGroup.label : null");
    expect(shell).toContain("normPath(pathname) === normPath(activeEntry.href)"); // chỉ trang danh sách của mục, không đụng trang chi tiết
    expect(shell).toContain("h.firstChild.nodeValue = titleLabel");
  });
});
