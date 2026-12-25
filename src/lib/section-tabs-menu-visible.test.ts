import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Anh 25/12: "Audit lâm sàng nút bảng kiểm ko bấm được" — thanh tab cuộn ngang cắt mất menu thả xuống.
describe("menu thả xuống trên thanh tab nhóm không bị cắt", () => {
  it("bỏ cuộn khi menu đang mở", () => {
    const css = readFileSync("src/app/audit-polish.css", "utf8");
    expect(css).toContain(".workspace-app .section-tabs:has(.st-menu-list){overflow:visible!important}");
  });
});
