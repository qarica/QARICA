import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Sóng nước ở menu trái và thanh trên của khung QARICA không bị lớp style cũ (final-visual-lock) thay mất.
describe("sóng nước khung chung QARICA", () => {
  const css = readFileSync("src/app/water-theme.css", "utf8");
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  it("water-theme nạp sau final-visual-lock và umc-theme", () => {
    expect(layout.indexOf('"./water-theme.css"')).toBeGreaterThan(layout.indexOf('"./final-visual-lock.css"'));
    expect(layout.indexOf('"./water-theme.css"')).toBeGreaterThan(layout.indexOf('"./umc-theme.css"'));
  });
  it("ảnh sóng menu trái và thanh trên dùng !important với cùng độ ưu tiên .workspace-app", () => {
    expect(css).toMatch(/\.workspace-app \.sidebar::before[^{]*\{[^}]*water-wave-sidebar\.jpg[^}]*!important/);
    expect(css).toMatch(/\.workspace-app \.topbar::before[^{]*\{[^}]*water-wave-header\.jpg[^}]*!important/);
  });
  it("nút Việc của tôi (nền xanh) không bị nền trắng mờ của thanh trên che mất icon", () => {
    const rule = css.split("\n").find((l) => l.includes(".topbar-right>:is(")) ?? "";
    expect(rule).toContain(":not(.my-work-launcher)");
  });
  // Anh chốt 25/12/2026: thanh trên cao hơn, có tiêu đề trang, sóng nước rõ; điện thoại gom nút ít dùng vào menu tài khoản.
  it("thanh trên cao 76px, hiện tiêu đề trang, điện thoại gom Năm/Quản trị vào menu tài khoản", () => {
    expect(css).toMatch(/\.workspace-app \.topbar,\.workspace-app \.qarica-topbar\{height:76px!important/);
    expect(css).toMatch(/\.workspace-app \.topbar \.mobile-current-page\{display:block!important/);
    expect(css).toMatch(/\.topbar-right>\.year-select-wrap,[^{]*\.admin-launcher\{display:none!important\}/);
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell).toContain('className="profile-dropdown-mobile"');
  });
  it("màn đăng nhập và màn chờ tải dùng ảnh sóng nước", () => {
    expect(css).toMatch(/\.login-page \.login-hero\{[^}]*water-wave-sidebar\.jpg/);
    expect(css).toMatch(/\.login-page \.login-panel::before\{[^}]*water-wave-header\.jpg/);
    // 26/12/2026 anh muốn "chân thật như thật, kiểu như sóng nước ở sidebar topbar": màn chờ dùng chính ảnh sóng đó.
    expect(readFileSync("src/app/loading.tsx", "utf8")).toContain("<WaterMark");
    expect(readFileSync("src/app/login-water.css", "utf8")).toContain("/brand/water-wave-header.jpg");
  });
});
