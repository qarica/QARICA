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
});
