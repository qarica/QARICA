import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(f, "utf8");

// Rà soát giao diện 25/12/2026: các lỗi khung chung được sửa trong PR này.
describe("rà soát giao diện 25/12/2026", () => {
  it("điện thoại: ẩn hộp đầu trang khi tiêu đề đã lên thanh trên và không còn nút thao tác", () => {
    const css = read("src/app/water-theme.css");
    expect(css).toMatch(/@media\(max-width:640px\)\{\s*\.workspace-app \.page-header\.qarica-title-in-topbar:not\(:has\(\.page-actions\)\)\{display:none!important\}/);
  });
  it("thanh trên đọc lại tiêu đề khi chữ tiêu đề đổi theo tên menu", () => {
    expect(read("src/components/app-shell.tsx")).toContain("mo.observe(main, { childList: true, subtree: true, characterData: true })");
  });
  it("màn đăng nhập: nút ngôn ngữ và lớp trang trí không chiếm chỗ làm lệch khung", () => {
    const css = read("src/app/water-theme.css");
    expect(css).toContain(".login-page .login-panel>.login-lang-select{position:absolute!important");
    expect(css).toContain(".login-page .login-panel>.login-panel-decor{position:absolute!important");
  });
  it("thanh bên: tên QARICA chỉ đọc một lần", () => {
    expect(read("src/components/app-shell.tsx")).toContain('<strong aria-label="QARICA" />');
  });
  it("Cấu hình hệ thống: loại hồ sơ hiện tên tiếng Việt, không hiện đường dẫn kỹ thuật", () => {
    const src = read("src/app/(app)/admin/overview/page.tsx");
    expect(src).toContain('INCIDENT: "Sự cố"');
    expect(src).not.toContain("<th>Route</th>");
  });
  it("Công văn: chỉ còn một dòng đếm số công văn", () => {
    const src = read("src/components/incoming-documents-client.tsx");
    expect(src).not.toContain('<span className="muted">{filteredDocuments.length} công văn</span>');
    expect(src).toContain('className="result-count"');
  });
  it("không đổi màu nút sang xanh ngọc (anh chọn giữ xanh dương)", () => {
    expect(read("src/app/umc-theme.css")).toContain("--umc-brand:#1d5fd0");
  });
});
