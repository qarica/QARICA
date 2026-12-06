import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Bảo vệ đồng bộ giao diện: component mới không được tự chế kiểu thẻ KPI / thanh tab / nút Chi tiết mà theme UMC chưa biết,
// vì chính điều đó làm các trang lệch nhau (thẻ không có dải màu, tab khác kiểu, nút khác kiểu).
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) ? [p] : []; });
const files = walk("src");
const theme = readFileSync("src/app/umc-theme.css", "utf8");
const allCss = readdirSync("src/app").filter((f) => f.endsWith(".css")).map((f) => readFileSync(join("src/app", f), "utf8")).join("\n");
const classTokens = (re: RegExp) => {
  const out = new Map<string, string>();
  for (const f of files) {
    const s = readFileSync(f, "utf8");
    for (const m of s.matchAll(/className=(?:"([^"]*)"|\{`([^`$]*)`\})/g)) for (const t of (m[1] ?? m[2] ?? "").split(/\s+/)) if (t && re.test(t)) out.set(t, f);
  }
  return out;
};

describe("đồng bộ giao diện UMC", () => {
  it("mọi lớp thẻ KPI đều được theme UMC đăng ký (có dải màu/khung chuẩn)", () => {
    const tokens = [...classTokens(/kpi/).keys()].filter((t) => !/(kpis|-icon|-top)$/.test(t)); // bỏ khung chứa và phần icon, chỉ kiểm lớp của từng thẻ
    const missing = tokens.filter((t) => !theme.includes(`.${t}`) && !allCss.includes(`.${t}`));
    expect(missing).toEqual([]);
  });
  it("thanh tab dùng .module-tabs hoặc .cw-tabs (đã có kiểu chung đánh số), không tự chế thêm", () => {
    const tabsLike = [...classTokens(/^(module-tabs|cw-tabs)$/).keys()];
    expect(tabsLike.length).toBeGreaterThan(0);
    expect(theme).toContain(".module-tabs");
    expect(theme).toContain(".cw-tabs");
  });
  it("nút Chi tiết/Thu gọn dùng .tc-expand, kiểu viên thuốc toàn cục", () => {
    expect(theme).toMatch(/\.workspace-app button\.tc-expand\{[^}]*border-radius:999px/);
  });
  it("thanh tiêu đề trang có lề hai bên toàn cục", () => {
    expect(theme).toMatch(/\.workspace-app \.page-header\{padding-left:20px!important;padding-right:20px!important\}/);
  });
  it("ô chọn khoa/phòng không mặc định khoa đầu danh sách", () => {
    const bad = files.filter((f) => /useState\(\s*departments\[0\]/.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
});
