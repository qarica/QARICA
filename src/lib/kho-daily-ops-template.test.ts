import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");

// Phản hồi: "Các giao diện các menu ... ngoại trừ kho xét nghiệm rất khó thao tác cho người dùng hàng ngày và giám sát
// hàng ngày của CEO" — áp khuôn Kho hóa chất: lọc tức thì, nút việc ngay trên dòng, nguyên tắc TQM 1 dòng, màn CEO duyệt tại chỗ.
describe("Khuôn Kho hóa chất cho thao tác hằng ngày", () => {
  it("Quản lý theo quá trình còn 1 dòng, bấm mới xổ — vẫn giữ đủ quy trình, nguyên tắc, liên kết", () => {
    const line = read("src/components/tqm-principle-line.tsx");
    expect(line).toContain('<details className="tqm-principle-line">');
    expect(line).toContain("Quy trình hồ sơ (");
    expect(line).toContain("Liên kết:");
  });

  it("bộ lọc tự áp dụng — không còn nút 'Áp dụng lọc' ở CAPA/Rủi ro", () => {
    for (const p of ["src/app/(app)/capa/page.tsx", "src/app/(app)/risks/page.tsx"]) {
      const s = read(p);
      expect(s).toContain("<AutoSubmitForm");
      expect(s).not.toContain("Áp dụng lọc");
    }
    expect(read("src/components/auto-submit-form.tsx")).toContain("form.requestSubmit()");
  });

  it("việc tiếp theo là nút bấm trên từng dòng (CAPA, Sự cố, Rủi ro, danh sách hồ sơ chung)", () => {
    expect(read("src/app/(app)/capa/page.tsx")).toContain('body={{action:"APPROVE"}} label="Duyệt CAPA"');
    expect(read("src/app/(app)/capa/page.tsx")).toContain('x.created_by!==user.id');
    expect(read("src/components/incident-registry-table.tsx")).toContain('<Link className={`button small ${r.serious ? "danger" : "secondary"}`} href={r.route}>{r.nextStep}</Link>');
    expect(read("src/app/(app)/risks/page.tsx")).toContain('href={r.route}>{nextStep(r)}</Link>');
    expect(read("src/components/registry-module-workspace.tsx")).toContain(">Mở xử lý</Link>");
  });

  it("CEO: hộp 'Việc chờ quyết định' dùng đúng quyền và đúng API workflow sẵn có; bảng ưu tiên ẩn mục bằng 0", () => {
    const inbox = read("src/components/ceo-decision-inbox.tsx");
    expect(inbox).toContain('hasPermission(user, "capa.manage")');
    expect(inbox).toContain('hasPermission(user, "procurement.approve_bgd")');
    expect(inbox).toContain("/api/capa/${c.record_id}/workflow");
    expect(inbox).toContain("/api/procurement/requests/${q.id}");
    expect(read("src/app/(app)/dashboard/page.tsx")).toContain("<CeoDecisionInbox user={user} />");
    expect(read("src/components/tqm-priority-board.tsx")).toContain("items.filter((item) => item.value > 0)");
  });
});

describe("Một kiểu ô chỉ số cho mọi menu", () => {
  it("các khối tổng quan dùng KpiRow (KpiCard chuẩn), không còn ô tự vẽ nhãn in hoa", () => {
    for (const f of ["corrective-safety-overview", "operations-obligations-overview", "risk-proactive-overview", "assessment-inspection-overview-v2", "tqm-registry-overview", "indicator-quality-overview"]) {
      const s = read(`src/components/${f}.tsx`);
      expect(s).toContain("<KpiRow");
      expect(s).not.toMatch(/<article className="(cs|ops|rp|av2|iq|tqm-registry)-kpi"/);
    }
    expect(read("src/components/kpi-row.tsx")).toContain("<KpiCard ");
  });
  it("hộp duyệt nói đúng lý do không có nút (người lập / đã duyệt bước trước) và chỉ ghi BGĐ", () => {
    const inbox = read("src/components/ceo-decision-inbox.tsx");
    expect(inbox).toContain("Anh/chị đã duyệt bước trước — cần thành viên BGĐ khác duyệt");
    expect(inbox).not.toContain("TGĐ\"");
  });
});

describe("Sidebar = nhóm, tab ngang = trang trong nhóm", () => {
  it("workspace không còn mở thành từng trang trong sidebar (trừ Cấu hình hệ thống)", () => {
    const nav = read("src/lib/navigation.ts");
    expect(nav).toContain('workspace.tabs.length > 1 && child.workspaceRoot === "/admin"');
  });
  it("thanh tab nhóm lấy đúng các trang của nhóm từ workspace-navigation", () => {
    expect(read("src/components/nav-group-bar.tsx")).toContain("visibleWorkspaceForPath(c.workspaceRoot, user)");
  });
  it("trang Lịch chỉ còn 1 hàng tab; trang con có cùng thanh tab nhóm", () => {
    expect(read("src/app/(app)/calendar/layout.tsx")).not.toContain("<nav");
    for (const sub of ["recurring", "blueprint", "gantt"]) expect(read(`src/app/(app)/calendar/${sub}/page.tsx`)).toContain('<NavGroupBar group="operations" active="/calendar"');
  });
});

describe("Quyền đọc mục tiêu/mốc đề án", () => {
  it("migration cấp SELECT (chỉ đọc) cho authenticated trên project_objectives và project_milestones", () => {
    const sql = read("supabase/migrations/20261203000001_project_objectives_milestones_read_grant_v1.sql");
    expect(sql).toContain("grant select on public.project_objectives to authenticated;");
    expect(sql).toContain("grant select on public.project_milestones to authenticated;");
    expect(sql).not.toMatch(/grant (insert|update|delete|all)/i);
  });
});
