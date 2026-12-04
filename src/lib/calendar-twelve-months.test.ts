import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync("src/app/(app)/calendar/page.tsx", "utf8");

describe("Lịch công tác chỉ hết tháng 12 của năm công tác", () => {
  it("không kéo chu kỳ sang tháng 3 năm sau", () => {
    expect(src).not.toContain("-03-31");
    expect(src).not.toContain("(workYear + 1) * 12");
    expect(src).toContain("const cycleEnd = `${workYear}-12-31`;");
    expect(src).toContain("workYear * 12 + 11");
  });
});
