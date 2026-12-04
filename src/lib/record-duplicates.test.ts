import { describe, expect, it } from "vitest";
import { rankDuplicates, titleSimilarity } from "./record-duplicates";

const c = (id: string, title: string, dept: string | null, created: string) => ({ id, record_code: id.toUpperCase(), title, owner_department_id: dept, created_at: created });

describe("gợi ý hồ sơ trùng", () => {
  it("tiêu đề tương tự được nhận ra, không phân biệt dấu câu/hoa thường", () => {
    expect(titleSimilarity("Té ngã tại Khoa Nội", "té ngã - khoa nội!")).toBeGreaterThan(0.6);
    expect(titleSimilarity("Té ngã tại Khoa Nội", "Sai sót thuốc phòng mổ")).toBe(0);
  });
  it("cùng khoa + gần ngày được gợi ý, khoa khác và quá xa thì không", () => {
    const m = rankDuplicates([
      c("a", "Té ngã khoa nội", "d1", "2026-12-01T03:00:00Z"),
      c("b", "Sự cố khác", "d2", "2026-12-01T03:00:00Z"),
      c("x", "Việc hoàn toàn khác", "d1", "2026-06-01T03:00:00Z"),
    ], { title: "Bệnh nhân té ngã khoa nội", departmentId: "d1", dateIso: "2026-12-03" });
    expect(m.map((x) => x.id)).toEqual(["a"]);
    expect(m[0].reasons).toContain("cùng khoa/phòng");
  });
  it("giới hạn số gợi ý và sắp theo điểm", () => {
    const list = Array.from({ length: 10 }, (_, i) => c(`r${i}`, "Té ngã khoa nội", "d1", "2026-12-02T00:00:00Z"));
    expect(rankDuplicates(list, { title: "té ngã khoa nội", departmentId: "d1", dateIso: "2026-12-03" }, 3)).toHaveLength(3);
  });
  it("không có khoa và ngày thì chỉ dựa vào tiêu đề (điểm 2 < ngưỡng) nên không gợi ý", () => {
    expect(rankDuplicates([c("a", "Té ngã khoa nội", "d1", "2026-12-01T00:00:00Z")], { title: "Té ngã khoa nội" })).toEqual([]);
  });
});
