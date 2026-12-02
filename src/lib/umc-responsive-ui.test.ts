import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("Giao diện: bỏ kéo ngang, sàn cỡ chữ, ẩn ghi chú phụ", () => {
  const css = readFileSync("src/app/umc-theme.css", "utf8");
  const client = readFileSync("src/components/global-responsive-ui.tsx", "utf8");
  it("bảng tràn khung được chuyển sang dạng thẻ có nhãn cột", () => {
    expect(client).toContain("umc-cards");
    expect(client).toContain("scrollWidth > wrap.clientWidth");
    expect(css).toContain("table.umc-cards");
    expect(css).toContain("attr(data-label)");
  });
  it("chữ nhỏ hơn 12px được nâng lên 12px", () => {
    expect(client).toContain("MIN_FONT_PX = 12");
    expect(css).toMatch(/\.umc-min-font\{font-size:12px!important\}/);
  });
  it("ghi chú phụ ẩn mặc định nhưng không ẩn .alert và hàng recheck", () => {
    expect(css).toContain(".scope-note");
    expect(css).toContain(":not(.recheck-row)");
    expect(css).not.toMatch(/\.alert[^{]*\{display:none/);
  });
  it("được gắn trong layout đã đăng nhập", () => {
    expect(readFileSync("src/app/(app)/layout.tsx", "utf8")).toContain("<GlobalResponsiveUi />");
  });
});
