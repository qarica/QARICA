import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("Gantt chỉ trải trong năm làm việc (12 tháng)", () => {
  it("TqmGantt dùng 12 cột, không còn 15", () => {
    const src = read("src/components/tqm-charts.tsx");
    expect(src).toContain("Array.from({length:12}");
    expect(src).not.toContain("length:15");
    expect(src).not.toMatch(/\/15\*100/);
  });
  it("trang Gantt lịch kết thúc ở 31/12 của năm làm việc", () => {
    const src = read("src/app/(app)/calendar/gantt/page.tsx");
    expect(src).toContain("const cycleEnd=`${workYear}-12-31`");
    expect(src).not.toContain("-03-31");
    expect(src).toContain("calc(100% / 12)");
    expect(src).not.toContain("/ 15");
  });
});
