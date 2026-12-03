import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseYearFilter, yearBounds } from "./year-filter";

const read = (p: string) => readFileSync(p, "utf8");

describe("Bộ lọc Năm riêng của trang (mặc định Tất cả)", () => {
  it("parseYearFilter chỉ nhận năm 4 chữ số hợp lệ, còn lại là không lọc", () => {
    expect(parseYearFilter("2026")).toBe(2026);
    expect(parseYearFilter(["2025", "2026"])).toBe(2025);
    for (const bad of [undefined, null, "", "abc", "26", "1999", "2201", "2026-01", "２０２６"]) expect(parseYearFilter(bad as never)).toBeNull();
  });
  it("yearBounds: [1/1, 1/1 năm sau) giờ Việt Nam và khoảng ngày 1/1-31/12", () => {
    expect(yearBounds(2026)).toEqual({ start: "2026-01-01T00:00:00+07:00", end: "2027-01-01T00:00:00+07:00", startDate: "2026-01-01", endDate: "2026-12-31" });
  });
  it("Minh chứng: lọc danh sách + 3 ô đếm theo năm tải lên, KHÔNG lọc dung lượng lưu trữ tổng", () => {
    const src = read("src/app/(app)/evidence/page.tsx");
    expect((src.match(/byYear\(supabase\.from\("evidence"\)/g) || []).length).toBe(4);
    expect(src).toContain('supabase.from("evidence").select("file_size")');
    expect(src).toContain("<YearFilter");
  });
  it("Đào tạo: lớp chưa lên kế hoạch / chưa có ngày hiệu lực luôn hiện dù lọc năm nào", () => {
    const src = read("src/components/procedure-trainings-page.tsx");
    expect(src).toContain("status.eq.NOT_PLANNED,effective_date.is.null,and(effective_date.gte.");
  });
  it("2 trang Đào tạo / Tự đọc hiểu đọc ?year= từ URL", () => {
    expect(read("src/app/(app)/procedure-trainings/page.tsx")).toContain("parseYearFilter(sp.year)");
    expect(read("src/app/(app)/tu-doc-hieu/page.tsx")).toContain("parseYearFilter((await searchParams).year)");
  });
});
