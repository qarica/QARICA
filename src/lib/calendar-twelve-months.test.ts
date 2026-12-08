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
  it("bảng chọn tháng và điều hướng quý không vượt năm công tác", () => {
    expect(src).not.toContain("length:15");
    expect(src).toContain("isVisibleCycleMonth(workYear, shiftMonth(selected.year, quarterMonthList[0].month, 3)");
  });
});

describe("Gantt không ghi chu kỳ sang năm sau", () => {
  it("thẻ KPI chu kỳ chỉ nêu năm công tác", () => {
    const g = readFileSync("src/app/(app)/calendar/gantt/page.tsx", "utf8");
    expect(g).not.toContain("Đến hết tháng 03");
    expect(g).not.toContain("${workYear+1}");
  });
});

describe("Lịch: mốc đã xong khác hẳn mốc còn mở", () => {
  it("có dấu ✓ và kiểu gạch ngang, không chỉ giảm opacity", () => {
    expect(src).toContain("cal-done-mark");
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(css).toContain(".calendar-event.success");
    expect(css).toContain("text-decoration:line-through");
  });
});

describe("Thư viện văn bản: huy hiệu rà soát không lặp", () => {
  it("ẩn huy hiệu trùng trong phần chi tiết của thẻ", () => {
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(css).toContain(".dp-doc-detail .dp-review .status-badge{display:none!important}");
  });
});
