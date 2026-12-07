import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { menuQuestionForPath } from "./menu-questions";

describe("Mỗi menu có 1 câu hỏi nhớ nhanh", () => {
  it("mọi đường dẫn trong sidebar và workspace đều có câu hỏi (thêm menu mới phải thêm vào menu-questions.ts)", () => {
    const sources = ["src/lib/navigation.ts", "src/lib/workspace-navigation.ts"].map((f) => readFileSync(f, "utf8")).join("\n");
    const hrefs = Array.from(new Set([...sources.matchAll(/href: "(\/[a-z0-9\-/]*)/g)].map((m) => m[1])));
    expect(hrefs.length).toBeGreaterThan(20);
    for (const href of hrefs) expect(menuQuestionForPath(href), `thiếu câu hỏi cho ${href}`).not.toBeNull();
  });

  it("khớp tiền tố dài nhất và Rủi ro hỏi đúng 'Cái gì có thể xảy ra?'", () => {
    expect(menuQuestionForPath("/risks/score-tool")).toBe("Cái gì có thể xảy ra?");
    expect(menuQuestionForPath("/capa")).toContain("tận gốc");
    expect(menuQuestionForPath("/unknown")).toBeNull();
  });

  it("AppShell hiển thị câu hỏi phía trên nội dung trang", () => {
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell).toContain("menuQuestionForPath(pathname)");
    expect(shell).toContain('className="menu-question"');
  });
});
