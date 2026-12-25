import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Anh báo 25/12/2026 "Trùng lặp tiêu đề": tên trang ở thanh trên lặp lại bằng tiêu đề lớn ngay dưới.
describe("tiêu đề trang chỉ hiện một lần", () => {
  const shell = readFileSync("src/components/app-shell.tsx", "utf8");
  const css = readFileSync("src/app/water-theme.css", "utf8");
  it("thanh trên lấy chữ của tiêu đề lớn đầu tiên trong trang, có dự phòng tên menu", () => {
    expect(shell).toContain('main.querySelector("h1")');
    expect(shell).toContain("{pageTitle || tabsLabel || currentNavLabel}");
  });
  it("tiêu đề trong trang được ẩn khỏi mắt nhưng vẫn còn cho trình đọc màn hình", () => {
    expect(css).toMatch(/main h1\.qarica-h1-in-topbar\{position:absolute!important;width:1px!important/);
  });
});
