import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/water-theme.css", "utf8");
const bar = readFileSync("src/components/safety-workspace-bar.tsx", "utf8");
const exp = readFileSync("src/components/global-table-csv-export.tsx", "utf8");

describe("đầu trang gọn 25/12", () => {
  it("bỏ dòng mô tả và khung đầu trang khi tiêu đề đã lên thanh trên", () => {
    expect(css).toContain(".page-header.qarica-title-in-topbar .page-header-main p");
    expect(css).toMatch(/\.page-header\.qarica-title-in-topbar\{background:transparent!important;border:0!important;box-shadow:none!important/);
    expect(css).not.toContain("topbar-page-desc");
  });
  it("đặt nút thao tác cùng hàng với thanh tab luồng việc", () => {
    expect(css).toContain(":has(> .page-header.qarica-title-in-topbar:has(.page-actions) + .cw-bar)");
  });
  it("nhóm lọc Sự cố dùng kiểu tab chung, không còn dấu |", () => {
    expect(bar).toContain('className="qarica-seg"');
    expect(bar).not.toContain('aria-hidden="true">|</span>');
    expect(css).toContain(".qarica-seg a.active");
  });
  it("không thêm nút Xuất Excel thứ hai khi trang đã có nút xuất", () => {
    expect(exp).toContain("hasOwnExport");
  });
});

describe("logo chữ Q xanh dương dùng tên file mới để máy đã lưu logo cá tải lại", () => {
  it("thanh bên, thanh trên, đăng nhập dùng qarica-q-xanh.svg", () => {
    for (const f of ["src/components/app-shell.tsx", "src/components/login-form.tsx", "src/app/login/page.tsx"]) {
      expect(readFileSync(f, "utf8")).toContain("/brand/qarica-q-xanh.svg");
    }
  });
});

describe("sóng nước thanh bên", () => {
  it("ẩn trên điện thoại để không đè chữ menu", () => {
    expect(css).toMatch(/@media \(max-width:900px\)\{\s*\.workspace-app \.sidebar::before,\.workspace-app \.sidebar:before\{display:none!important\}/);
  });
});
