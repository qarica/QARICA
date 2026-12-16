import { describe, expect, it } from "vitest";
import { summarizeLadder } from "./ladder-scoring";
import { ladderFromRows, scoreBreakdown, type DashRow } from "./set-dashboard";

const row = (p: Partial<DashRow>): DashRow => ({
  code: "", standardCode: "", standardName: "", part: "", chapter: "", level: null, applicable: true, leveled: "",
  score: null, maxScore: 5, status: "", dept: "", sampleTotal: null, samplePass: null, riskFreq: "", riskConseq: "", riskLevel: "", ...p,
});

describe("QĐ 6858 mục 10.2–10.3: C3, C5 hệ số 2", () => {
  it("điểm trung bình chia cho tổng hệ số", () => {
    const rows = [row({ code: "A1.1", chapter: "A1", score: 3 }), row({ code: "C3.1", chapter: "C3", score: 5, weight: 2 })];
    const s = scoreBreakdown(rows);
    expect(s.overall.avg).toBeCloseTo((3 + 5 * 2) / 3, 6);
    expect(s.overall.pctOfMax).toBeCloseTo(13 / 15, 6);
    expect(s.overall.points).toBe(8);
  });
  it("không có hệ số thì như trung bình thường", () => {
    const s = scoreBreakdown([row({ score: 2 }), row({ score: 4 })]);
    expect(s.overall.avg).toBe(3);
  });
  it("tiêu chí không áp dụng không vào mẫu số", () => {
    const s = scoreBreakdown([row({ code: "A1.1", score: 4 }), row({ code: "C5.1", score: 1, weight: 2, applicable: false })]);
    expect(s.overall.avg).toBe(4);
  });
  it("bậc thang dùng hệ số của tiêu chí", () => {
    const sub = (code: string, lv: number, w: number) => row({ code: `${code}.M${lv}`, standardCode: code, chapter: code.slice(0, 2), level: lv, leveled: "PASS", weight: w });
    const rows = [sub("A1.1", 1, 1), sub("A1.1", 2, 1), sub("C5.2", 1, 2), sub("C5.2", 2, 2), sub("C5.2", 3, 2), sub("C5.2", 4, 2)];
    const l = ladderFromRows(rows);
    expect(l.criteria.map(c => c.level)).toEqual([2, 4]);
    expect(l.overall.avg).toBeCloseTo((2 + 4 * 2) / 3, 6);
  });
});

describe("Tiêu chí không có tiểu mục trong đợt bậc thang", () => {
  it("dùng mức nhập tay (đợt 83 tiêu chí cũ)", () => {
    const rows = [row({ code: "A1.1", chapter: "A1", score: 4 }), row({ code: "C3.1", chapter: "C3", score: 2, weight: 2 }), row({ code: "C4.5", chapter: "C4", score: null })];
    const l = ladderFromRows(rows);
    expect(l.criteria.map(c => [c.criterion, c.level])).toEqual([["A1.1", 4], ["C3.1", 2], ["C4.5", null]]);
    expect(l.overall.avg).toBeCloseTo((4 + 2 * 2) / 3, 6);
    expect(l.provisional).toBe(true);
  });
  it("tiêu chí có tiểu mục thì bỏ qua mức nhập tay", () => {
    const s = summarizeLadder([{ criterion: "A1.1", level: 1, result: "FAIL" }], () => "A", { fixed: new Map([["A1.1", 5]]) });
    expect(s.criteria).toHaveLength(1);
    expect(s.criteria[0].level).toBe(1);
  });
});
