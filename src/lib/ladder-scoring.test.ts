import { describe, expect, it } from "vitest";
import { ladderLevel, summarizeLadder, type LadderItem } from "./ladder-scoring";

const it_ = (level: number, result: LadderItem["result"]): LadderItem => ({ criterion: "A1.1", level, result });
describe("chấm bậc thang 1–5 (Bộ 2.0)", () => {
  it("một lỗi Mức 1 → Mức 1, dù các mức cao đều Đạt", () => {
    const r = ladderLevel([it_(1, "FAIL"), it_(2, "PASS"), it_(3, "PASS")]);
    expect(r.level).toBe(1); expect(r.complete).toBe(true);
  });
  it("không lỗi Mức 1, đạt hết Mức 2 và 3, Mức 4 có Không đạt → Mức 3", () => {
    const r = ladderLevel([it_(1, "PASS"), it_(2, "PASS"), it_(3, "PASS"), it_(4, "PASS"), it_(4, "FAIL"), it_(5, "PASS")]);
    expect(r.level).toBe(3); expect(r.complete).toBe(true);
  });
  it("Mức 2 có Không đạt → vẫn Mức 1", () => {
    expect(ladderLevel([it_(1, "PASS"), it_(2, "FAIL")]).level).toBe(1);
  });
  it("đạt toàn bộ → Mức 5", () => {
    expect(ladderLevel([1, 2, 3, 4, 5].map(l => it_(l, "PASS"))).level).toBe(5);
  });
  it("mức toàn N/A được bỏ qua, không chặn bậc thang", () => {
    expect(ladderLevel([it_(1, "PASS"), it_(2, "PASS"), it_(3, "NA"), it_(4, "PASS")]).level).toBe(4);
  });
  it("còn tiểu mục chưa chấm → tạm tính (cận dưới), chưa đủ dữ liệu → null", () => {
    const a = ladderLevel([it_(1, "PASS"), it_(2, "PASS"), it_(3, null)]);
    expect(a.level).toBe(2); expect(a.complete).toBe(false);
    expect(ladderLevel([it_(1, null), it_(2, null)]).level).toBeNull();
  });
  it("tổng hợp theo nhóm: phân bố và điểm trung bình", () => {
    const items: LadderItem[] = [
      { criterion: "A1.1", level: 1, result: "PASS" }, { criterion: "A1.1", level: 2, result: "PASS" },
      { criterion: "A1.2", level: 1, result: "FAIL" },
      { criterion: "B1.1", level: 1, result: "PASS" }, { criterion: "B1.1", level: 2, result: "FAIL" },
    ];
    const s = summarizeLadder(items, c => c.split(".")[0]);
    expect(s.overall.dist[2]).toBe(1); expect(s.overall.dist[1]).toBe(2);
    expect(s.overall.avg).toBeCloseTo(4 / 3);
    expect(s.groups.map(g => g.key).sort()).toEqual(["A1", "B1"]);
    expect(s.provisional).toBe(false);
  });
});
