import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");

describe("Quản lý HSBA: gộp lỗi lặp, nhắc rà lại bảng kiểm, màn Hôm nay", () => {
  it("gộp lỗi lặp: cùng khoa + cùng tiêu chí đang có lỗi mở thì tăng recurrence_count thay vì tạo lỗi trùng", () => {
    const route = read("src/app/api/hsba-audit/audits/route.ts");
    expect(route).toContain('.neq("status", "RESOLVED")');
    expect(route).toContain('.eq("department_id", departmentId)');
    expect(route).toContain("recurrence_count: existing.recurrence_count + 1");
    expect(route).toContain("findings_merged: findingsMerged");
    const sql = read("supabase/migrations/20261205000002_hsba_recurrence_and_document_review_v1.sql");
    expect(sql).toContain("recurrence_count integer not null default 1");
  });
  it("nhắc rà lại: so nhãn bản văn bản hiện tại với nhãn lúc gắn/rà lại gần nhất; có nút Đã rà giữ nguyên", () => {
    const list = read("src/app/api/hsba-audit/checklist-templates/route.ts");
    expect(list).toContain("document_review_needed:");
    expect(list).toContain("linked_document_version_label");
    const patch = read("src/app/api/hsba-audit/checklist-templates/[id]/route.ts");
    expect(patch).toContain("body.ack_document_version === true");
    expect(read("src/components/hsba-checklist-client.tsx")).toContain("Đã rà, giữ nguyên");
  });
  it("màn Hôm nay: việc cần làm, số liệu tháng, hồ sơ vừa kiểm; lấy từ bảng audit/finding hiện có", () => {
    const panel = read("src/components/hsba-today-panel.tsx");
    for (const text of ["Việc cần làm", "Tháng này", "Hồ sơ vừa kiểm"]) expect(panel).toContain(text);
    const page = read("src/app/(app)/hsba-audit/_views/overview-view.tsx");
    expect(page).toContain('.from("hsba_audits")');
    expect(page).toContain("recurringFindings");
  });
  it("tab Bảng kiểm: thẻ mẫu + trình sửa full width, import Excel và tạo mới gấp trong details", () => {
    const client = read("src/components/hsba-checklist-client.tsx");
    expect(client).toContain("hsba-tpl-grid");
    expect(client).toContain('className="hsba-tpl-details"');
    expect(client).toContain("Import bảng kiểm từ Excel");
    expect(client).not.toContain("Tạo từ mẫu dựng sẵn");
    expect(client).not.toContain("QtktPresetCreateClient");
  });
});
