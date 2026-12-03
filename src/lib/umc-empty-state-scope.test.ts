import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Ô trống của bảng: chỉ ép khối ở bảng dạng thẻ", () => {
  const css = readFileSync("src/app/umc-theme.css", "utf8");
  it("quy tắc ép tr/td thành khối gắn với table.umc-cards, không áp cho bảng thường", () => {
    expect(css).toContain(".workspace-app table.umc-cards tr:has(>td[data-stt-span]){display:block!important}");
    expect(css).toContain(".workspace-app table.umc-cards td[data-stt-span]{display:block!important");
    expect(css).not.toMatch(/\.workspace-app table tr:has\(>td\[data-stt-span\]\)/);
    expect(css).not.toMatch(/\.workspace-app table td\[data-stt-span\]\{display:block/);
  });
});
