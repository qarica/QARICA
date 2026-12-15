import { describe, expect, it } from "vitest";
import { breakdownBy, chapterKey, ladderFromRows, rankFromRows, riskMatrixCounts, scoreBreakdown, structureOverview, type DashRow } from "./set-dashboard";

const row = (o: Partial<DashRow>): DashRow => ({ code: "x", standardCode: "1.1.1", standardName: "", part: "", chapter: "CHƯƠNG 1", level: 1, applicable: true, leveled: "", score: null, maxScore: null, status: "NOT_STARTED", dept: "", sampleTotal: null, samplePass: null, riskFreq: "", riskConseq: "", riskLevel: "", ...o });

describe("dashboard theo bộ tiêu chí", () => {
  it("đếm Đạt/Không đạt/N/A/Chưa chấm theo chương và theo mức", () => {
    const g = breakdownBy([row({ leveled: "PASS" }), row({ leveled: "FAIL" }), row({ leveled: "NA" }), row({}), row({ applicable: false, level: 2 })], chapterKey)[0];
    expect(g.counts).toMatchObject({ total: 5, pass: 1, fail: 1, na: 2, pending: 1 });
    expect(g.byLevel[1].total).toBe(4); expect(g.byLevel[2].na).toBe(1);
  });
  it("chương lấy từ mã tiêu chuẩn khi bộ không có tên chương (Bộ 2.0)", () => {
    expect(chapterKey(row({ chapter: "", standardCode: "A1.3" }))).toBe("A1");
  });
  it("ma trận nguy cơ chỉ đếm tiêu chí Không đạt có đủ tần suất và hậu quả", () => {
    const m = riskMatrixCounts([row({ leveled: "FAIL", riskFreq: "LIKELY", riskConseq: "MAJOR" }), row({ leveled: "FAIL" }), row({ leveled: "PASS", riskFreq: "RARE", riskConseq: "NONE" })]);
    expect(m.cells["LIKELY|MAJOR"]).toBe(1); expect(m.scored).toBe(1); expect(m.failNoRisk).toBe(1);
    expect(m.levelOf("LIKELY", "MAJOR")).toBe("VERY_HIGH");
  });
  it("xếp hạng TCCS từ dòng kết quả", () => {
    const rows = Array.from({ length: 10 }, (_, i) => row({ code: `c${i}`, leveled: "PASS" }));
    expect(rankFromRows(rows).tier).not.toBe("NONE");
  });
  it("bậc thang suy ra từ dòng kết quả theo tiêu chí", () => {
    const rows = [row({ standardCode: "A1.1", level: 1, leveled: "PASS" }), row({ standardCode: "A1.1", level: 2, leveled: "PASS" }), row({ standardCode: "A1.1", level: 3, leveled: "FAIL" })];
    expect(ladderFromRows(rows).criteria[0].level).toBe(2);
  });
  it("điểm trung bình và % điểm tối đa cho bộ chấm điểm", () => {
    const s = scoreBreakdown([row({ score: 4, maxScore: 5 }), row({ score: 2, maxScore: 5 }), row({ score: null })]);
    expect(s.overall.avg).toBe(3); expect(s.overall.pctOfMax).toBeCloseTo(0.6);
  });
  it("tiêu chí điểm thưởng cộng riêng, không vào mẫu số điểm chuẩn (48TC: 100 + C1 tối đa +5)", () => {
    const s = scoreBreakdown([
      row({ code: "A1", chapter: "Nhóm A", score: 60, maxScore: 60 }),
      row({ code: "B1", chapter: "Nhóm B", score: 30, maxScore: 40 }),
      row({ code: "C1", chapter: "Điểm thưởng (nhóm C)", score: 5, maxScore: 5, bonus: true }),
    ]);
    expect(s.overall.points).toBe(90); expect(s.overall.maxPoints).toBe(100); expect(s.overall.pctOfMax).toBeCloseTo(0.9);
    expect(s.overall.criteria).toBe(2);
    expect(s.bonus).toEqual({ criteria: 1, scored: 1, points: 5, maxPoints: 5 });
    expect(s.groups.map(g => g.key)).toEqual(["Nhóm A", "Nhóm B"]);
    const none = scoreBreakdown([row({ score: 3, maxScore: 5 })]);
    expect(none.bonus).toEqual({ criteria: 0, scored: 0, points: 0, maxPoints: 0 });
  });
  it("tổng quan cấu trúc đối chiếu số lượng với văn bản gốc", () => {
    const items = [
      { itemType: "CRITERION", parentId: null, level: null, standardCode: "1.1.1", chapter: "C1", part: "A" },
      { itemType: "SUBITEM", parentId: "p", level: 1, standardCode: "1.1.1", chapter: "C1", part: "A" },
      { itemType: "SUBITEM", parentId: "p", level: 2, standardCode: "1.1.1", chapter: "C1", part: "A" },
    ];
    const o = structureOverview(items, { parents: 1, children: 2 });
    expect(o.check?.parentsOk && o.check?.childrenOk).toBe(true);
    expect(o.rows[0]).toMatchObject({ standards: 1, total: 2 }); expect(o.rows[0].byLevel[2]).toBe(1);
    expect(structureOverview(items, { parents: 112, children: 2026 }).check?.parentsOk).toBe(false);
  });
});
