import type { NavGroup, NavItem, UserContext } from "@/lib/types";
import { EMR_CATEGORIES } from "@/lib/emr-categories";
import { visibleWorkspaceForPath, workspaceLandingHref } from "@/lib/workspace-navigation";

type WorkspaceChildDef = { label: string; icon: string; workspaceRoot: string };
type DirectChildDef = { label: string; icon: string; href: string; permission?: string; anyPermissions?: string[]; tabGroup?: string };
type ChildDef = WorkspaceChildDef | DirectChildDef;

function isWorkspaceChild(child: ChildDef): child is WorkspaceChildDef {
  return "workspaceRoot" in child;
}

type NavGroupDef = { id: string; label: string; icon: string; section?: string; children: ChildDef[]; footer?: boolean };

// Navigation V3: main sidebar presentation only. Groups children under four
// accordion sections; underlying routes/permissions/workspace semantics are
// unchanged. EMR and Admin keep their own internal navigation (EMR command
// center readiness grid, Admin workspace-strip) - those screens are reached
// through their single sidebar entry, not duplicated here. Admin's entry is
// workspaceRoot-based (not a hand-maintained anyPermissions list) so its
// visibility always tracks the real per-tab permissions declared once in
// workspace-navigation.ts - one source of truth for who can see it.
//
// `footer: true` groups render in a visually separated block at the bottom
// of the sidebar's main menu list (below a divider), not interleaved with
// the organization-wide business modules above - utility destinations
// (Cấu hình hệ thống) read as a distinct tier from the shared QLCL/EMR/
// procurement-style modules.
//
// "Việc của tôi" is intentionally NOT in this sidebar at all (explicit
// request, 2026-10-15): it's a personal/always-on tool, not an
// organization-wide module, so hard-coding it into the master menu would
// bury it one accordion click away like everything else here. It lives in
// the topbar (AppShell, next to the notification bell) instead - always one
// click away regardless of which module is open.
//
// The floating quick-capture button (GlobalQuickCapture) and the separate
// "Sổ tay cá nhân" (/me) topbar icon button were both removed by explicit
// request (2026-11-13) - neither needs its own dedicated entry point.
// GlobalQuickCapture's component file and /me's page both still exist
// (unlinked), only the entry points were removed.
//
// "Lịch QLCL" moved out of the Điều hành chất lượng accordion the same way
// (explicit request: "dời Calendar thành 1 nút riêng để dễ xem lịch") - it
// now has its own topbar icon button (AppShell, next to "Việc của tôi"),
// reachable in one click instead of expand-group-then-click. The topbar
// button is gated on the same permission set /calendar/page.tsx itself
// checks (hasAnyPermission over 8 codes), not just dashboard.view - closing
// a pre-existing gap where a user with e.g. only plans.manage could open
// /calendar by URL but never saw it in the old sidebar entry.
const NAV_GROUPS: NavGroupDef[] = [
  {
    id: "operations",
    label: "Điều hành chất lượng",
    icon: "layout-dashboard",
    section: "Điều hành & Quản trị",
    children: [
      { label: "Tổng quan chất lượng", href: "/dashboard", icon: "layout-dashboard", permission: "dashboard.view" },
      { label: "Kế hoạch & Điều hành", icon: "target", workspaceRoot: "/plans" },
    ],
  },
  // Yêu cầu tường minh: "Tách lịch công tác thành menu riêng" - không còn là tab con của Kế hoạch & Điều hành.
  {
    id: "calendar",
    label: "Lịch công tác",
    icon: "calendar-days",
    section: "Điều hành & Quản trị",
    children: [
      { label: "Lịch công tác", href: "/calendar", icon: "calendar-days", anyPermissions: ["dashboard.view", "tasks.view", "plans.view", "plans.manage", "monitoring.view", "monitoring.perform", "inspections.view"] },
    ],
  },
  // Không gian "Báo cáo & Phản hồi": nơi mọi người (kể cả nhân viên ngoài QLCL) ghi nhận sự cố/phản ánh - tách khỏi nhóm xử lý chất lượng.
  {
    id: "incident-intake",
    label: "Sự cố & Phản ánh",
    icon: "message-circle-warning",
    section: "Báo cáo & Phản hồi",
    children: [
      { label: "Sự cố & Phản ánh", icon: "message-circle-warning", workspaceRoot: "/incidents" },
    ],
  },
  {
    id: "quality-management",
    label: "Quản lý chất lượng",
    icon: "shield-check",
    section: "Chất lượng & Khắc phục",
    children: [
      { label: "Đo lường & Giám sát", icon: "gauge", workspaceRoot: "/indicators" },
      { label: "Đánh giá & Kiểm tra", icon: "clipboard-check", workspaceRoot: "/assessments" },
      { label: "Rủi ro & FMEA", icon: "triangle-alert", workspaceRoot: "/risks" },
      { label: "Khắc phục & CAPA", icon: "refresh-cw", workspaceRoot: "/findings" },
      { label: "Cải tiến chất lượng", icon: "lightbulb", workspaceRoot: "/improvement/projects" },
      { label: "Kho minh chứng", icon: "folder-check", workspaceRoot: "/evidence" },
      { label: "Báo cáo & Phân tích QLCL", href: "/analytics", icon: "trending-up", permission: "reports.analytics" },
    ],
  },
  {
    id: "digital-systems",
    label: "Bệnh án điện tử",
    icon: "network",
    section: "Chuyên môn & Hồ sơ",
    // Explicit request: show all 11 EMR destinations as individual sidebar
    // rows instead of EMR's own horizontal EmrWorkspaceNav strip (removed).
    // Generated from EMR_CATEGORIES (single source of truth, also used by
    // the EMR dashboard readiness grid) instead of a hand-duplicated list,
    // so a category added/renamed there never has to be repeated here.
    children: [
      { label: "Tổng quan EMR", href: "/emr", icon: "layout-dashboard", permission: "emr.view" },
      { label: "Timeline", href: "/emr/timeline", icon: "chart-spline", permission: "emr.view" },
      ...EMR_CATEGORIES.map((c) => ({ label: c.label, href: `/emr/${c.slug}`, icon: c.icon, permission: "emr.view", tabGroup: "Hạng mục" })),
    ],
  },
  {
    id: "hsba-audit",
    label: "Audit Lâm sàng",
    icon: "clipboard-list",
    section: "Chuyên môn & Hồ sơ",
    children: [
      { label: "Mô hình bệnh tật", href: "/hsba-audit/mo-hinh-benh-tat", icon: "chart-spline", permission: "hsba_audit.view" },
      { label: "Bảng kiểm chất lượng", href: "/hsba-audit/chat-luong", icon: "list-checks", permission: "hsba_audit.view", tabGroup: "Bảng kiểm" },
      { label: "Bảng kiểm phác đồ điều trị", href: "/hsba-audit/phac-do-dieu-tri", icon: "clipboard-check", permission: "hsba_audit.view", tabGroup: "Bảng kiểm" },
      { label: "Bảng kiểm quy trình kỹ thuật", href: "/hsba-audit/quy-trinh-ky-thuat", icon: "file-text", permission: "hsba_audit.view", tabGroup: "Bảng kiểm" },
      { label: "Sinh hoạt chuyên môn", href: "/clinical-meetings", icon: "users", permission: "clinical_meeting.view" },
    ],
  },
  {
    // Menu cấp 1 riêng (yêu cầu tường minh 2026-12-10): trước đây là một tab con của "Quản lý HSBA".
    // Một mục con duy nhất nên hiển thị như liên kết trực tiếp ở thanh bên.
    id: "bhyt-review",
    label: "Rà soát chi phí BHYT",
    icon: "insurance-badge",
    section: "Chuyên môn & Hồ sơ",
    children: [
      { label: "Rà soát chi phí BHYT", href: "/bhyt-review", icon: "insurance-badge", permission: "bhyt_review.view" },
    ],
  },
  {
    id: "technique-catalog",
    label: "Danh mục kỹ thuật",
    icon: "stethoscope",
    section: "Chuyên môn & Hồ sơ",
    children: [
      { label: "Tổng quan", href: "/technique-catalog/tong-quan", icon: "layout-dashboard", permission: "technique_catalog.view" },
      { label: "Danh mục kỹ thuật", href: "/technique-catalog", icon: "list-checks", permission: "technique_catalog.view" },
      { label: "Phê duyệt theo khoa", href: "/technique-catalog/phe-duyet", icon: "clipboard-check", permission: "technique_catalog.view" },
      { label: "Phân quyền bác sĩ", href: "/technique-catalog/phan-quyen", icon: "badge-check", permission: "technique_catalog.view" },
      { label: "Dữ liệu nguồn & chuẩn hóa", href: "/technique-catalog/du-lieu-nguon", icon: "file-input", permission: "technique_catalog.view" },
    ],
  },
  {
    id: "physician-license",
    label: "Quản lý hành nghề",
    icon: "badge-check",
    section: "Chuyên môn & Hồ sơ",
    children: [
      { label: "Quản lý hành nghề", href: "/practitioner-credentials", icon: "badge-check", anyPermissions: ["practitioner_credentials.view", "physician_license.view"] },
    ],
  },
  {
    id: "infection-control",
    label: "Kiểm soát nhiễm khuẩn",
    icon: "shield-alert",
    section: "Chuyên môn & Hồ sơ",
    children: [
      { label: "Giám sát nhiễm khuẩn bệnh viện", href: "/infection-control", icon: "shield-alert", permission: "infection_control.view" },
      { label: "Giám sát vệ sinh tay", href: "/infection-control/hand-hygiene", icon: "droplets", permission: "infection_control.view" },
    ],
  },
  {
    id: "incoming-documents",
    label: "Quản lý công văn",
    icon: "file-input",
    section: "Tài liệu & Thiết bị",
    children: [
      { label: "Quản lý công văn", href: "/incoming-documents", icon: "file-input", permission: "incoming_documents.view" },
    ],
  },
  {
    id: "document-publications",
    label: "Quản lý văn bản",
    icon: "file-text",
    section: "Tài liệu & Thiết bị",
    children: [
      { label: "Kiểm soát tài liệu", href: "/document-publications", icon: "file-text", permission: "document_publication.view" },
      // Báo cáo thực tế: "Phần theo dõi quy trình đào tạo chưa thấy kết nối với
      // kiểm soát tài liệu... nên làm menu theo dõi gồm cả 2 nội dung [Tự đọc
      // hiểu + Cần đào tạo] để control chứ ko đưa phần xác nhận vào thư viện
      // văn bản" - trang này giờ theo dõi CẢ 2 hình thức phổ biến tài liệu
      // (DISSEMINATION_TYPES), không chỉ Cần đào tạo như tên cũ. anyPermissions
      // thay vì permission đơn: ai xem được 1 trong 2 module liên quan
      // (document_publication.view hoặc procedure_training.view) đều thấy menu
      // theo dõi chung này.
      { label: "Đào tạo", href: "/procedure-trainings", icon: "book-open", anyPermissions: ["procedure_training.view", "document_publication.view"] },
      { label: "Tự đọc hiểu", href: "/tu-doc-hieu", icon: "clipboard-check", anyPermissions: ["procedure_training.view", "document_publication.view"] },
    ],
  },
  {
    id: "medical-equipment",
    label: "Quản lý TTBYT",
    icon: "cog",
    section: "Tài liệu & Thiết bị",
    children: [
      { label: "Quản lý TTBYT", href: "/medical-equipment", icon: "cog", permission: "medical_equipment.view" },
    ],
  },
  // Yêu cầu tường minh: menu độc lập, không liên kết các menu khác (không gắn
  // khoa/phòng TTBYT, không gắn bệnh nhân hay mua sắm) - chỉ quản lý kho hóa
  // chất/VTYT khoa Xét nghiệm (nhập–xuất–tồn theo lô/hạn dùng).
  {
    id: "lab-supplies",
    label: "Kho xét nghiệm",
    icon: "droplets",
    children: [
      { label: "Kho xét nghiệm", href: "/lab-supplies/hoa-chat", icon: "droplets", permission: "lab_supplies.view" },
    ],
  },
  // Yêu cầu tường minh: xoá menu "Kế hoạch công việc" khỏi sidebar
  // (2026-11-12) - các trang/API/bảng dữ liệu 5W1H/SMART/Eisenhower vẫn
  // giữ nguyên, chỉ không còn điểm vào từ menu chính nữa.
  {
    id: "system-config",
    label: "Cấu hình hệ thống",
    icon: "settings",
    section: "Điều hành & Quản trị",
    footer: true,
    children: [
      { label: "Cấu hình hệ thống", icon: "settings", workspaceRoot: "/admin" },
    ],
  },
];

function resolveChild(child: ChildDef, user: UserContext): NavItem | null {
  const permissionSet = new Set(user.permissions);
  if (isWorkspaceChild(child)) {
    const landing = workspaceLandingHref(child.workspaceRoot, user);
    return landing ? { label: child.label, href: landing, icon: child.icon, workspaceRoot: child.workspaceRoot } : null;
  }
  if (child.permission && !permissionSet.has(child.permission)) return null;
  if (child.anyPermissions?.length && !child.anyPermissions.some((permission) => permissionSet.has(permission))) return null;
  return { label: child.label, href: child.href, icon: child.icon, ...(child.tabGroup ? { tabGroup: child.tabGroup } : {}) };
}

// Thanh tab ngang của workspace đã bỏ (yêu cầu tường minh: "giữ sidebar, bỏ thanh ngang"): mọi trang con trước đây chỉ vào được
// bằng tab giờ là từng dòng trong sidebar, giống cách EMR đã làm. Workspace có từ 2 tab hiển thị được trở lên thì mở ra thành
// từng tab (mỗi dòng tự nhận active theo href của nó, không mang workspaceRoot để không sáng cả nhóm); chỉ còn 1 tab thì giữ
// nguyên 1 dòng như cũ. Quyền xem từng tab vẫn lấy từ workspace-navigation.ts - một nguồn sự thật.
function expandWorkspaceChild(child: ChildDef, user: UserContext): NavItem[] {
  if (!isWorkspaceChild(child)) {
    const one = resolveChild(child, user);
    return one ? [one] : [];
  }
  // Yêu cầu tiếp theo (2026-11-29): "tab ngang và tab sidebar chưa tương ứng theo nhóm" → sidebar = NHÓM (1 dòng/workspace,
  // sáng khi đang ở bất kỳ trang nào của nhóm), thanh tab ngang trên trang = các trang trong nhóm. Riêng Cấu hình hệ thống
  // (/admin) không có thanh tab ngang nên vẫn mở thành từng dòng trong sidebar.
  const workspace = visibleWorkspaceForPath(child.workspaceRoot, user);
  if (workspace && workspace.tabs.length > 1 && child.workspaceRoot === "/admin") {
    // Anh chọn 25/12: thanh tab Cấu hình chỉ giữ 5 tab chính; các trang còn lại gom vào nút "⋯ Thêm" (tabGroup gộp các dòng liền nhau).
    const ADMIN_MORE = new Set(["/admin/user-groups", "/admin/org-chart", "/admin/settings", "/admin/audit-log"]);
    const items = workspace.tabs.map((tab) => ({ label: tab.label, href: tab.href, icon: tab.icon, ...(ADMIN_MORE.has(tab.href) ? { tabGroup: "⋯ Thêm" } : {}) }));
    return [...items.filter((i) => !("tabGroup" in i)), ...items.filter((i) => "tabGroup" in i)];
  }
  const one = resolveChild(child, user);
  return one ? [one] : [];
}

export function visibleNavGroups(user: UserContext): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    icon: group.icon,
    footer: group.footer,
    section: group.section,
    children: group.children.flatMap((child) => expandWorkspaceChild(child, user)),
  })).filter((group) => group.children.length > 0);
}
