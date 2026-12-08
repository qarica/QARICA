import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("thanh dọc sidebar", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "src/app/umc-theme.css"), "utf8");
  it("mép phải sidebar là thanh xanh đậm ở giữa, mờ dần hai đầu; nút thu gọn có viền đủ đậm", () => {
    expect(css).toMatch(/\.workspace-app \.sidebar::after\{[^}]*linear-gradient\(to bottom,rgba\(59,130,246,0\) 0%[^}]*#2563EB 50%/);
    expect(css).toMatch(/\.workspace-app \.sidebar-handle\{border:1\.5px solid #5B8DD6!important/);
  });
});
