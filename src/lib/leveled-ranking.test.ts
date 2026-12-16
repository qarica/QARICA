import { describe, expect, it } from "vitest";
import { effectiveResult, isHighRisk, rankHospital, riskLevel, type CriterionInput } from "./leveled-ranking";

const mk = (standard: string, level: 1 | 2 | 3, result: CriterionInput["result"], extra: Partial<CriterionInput> = {}): CriterionInput => ({ standard, level, result, ...extra });
const many = (standard: string, level: 1 | 2 | 3, pass: number, fail: number) =>
  [...Array(pass)].map(() => mk(standard, level, "PASS")).concat([...Array(fail)].map(() => mk(standard, level, "FAIL")));

describe("ma trận nguy cơ 5×5 (Bảng 3 TCCS)", () => {
  it("các ô đã đối chiếu với tài liệu", () => {
    expect(riskLevel("RARE", "NONE")).toBe("LOW");
    expect(riskLevel("RARE", "SEVERE")).toBe("HIGH");
    expect(riskLevel("UNLIKELY", "MAJOR")).toBe("HIGH");
    expect(riskLevel("POSSIBLE", "MODERATE")).toBe("HIGH");
    expect(riskLevel("POSSIBLE", "SEVERE")).toBe("VERY_HIGH");
    expect(riskLevel("LIKELY", "MAJOR")).toBe("VERY_HIGH");
    expect(riskLevel("CERTAIN", "NONE")).toBe("MEDIUM");
    expect(riskLevel("CERTAIN", "MODERATE")).toBe("HIGH");
    expect(isHighRisk("HIGH") && isHighRisk("VERY_HIGH") && !isHighRisk("MEDIUM")).toBe(true);
  });
});

describe("kết quả hiệu lực của tiêu chí (5.2)", () => {
  it("mẫu ≥80% là Đạt, <80% là Không đạt", () => {
    expect(effectiveResult(mk("1.1.1", 1, null, { sampleTotal: 10, samplePass: 8 }))).toBe("PASS");
    expect(effectiveResult(mk("1.1.1", 1, null, { sampleTotal: 10, samplePass: 7 }))).toBe("FAIL");
  });
  it("Không áp dụng giữ nguyên; chưa đánh giá là null", () => {
    expect(effectiveResult(mk("1.1.1", 1, "NA"))).toBe("NA");
    expect(effectiveResult(mk("1.1.1", 1, null))).toBeNull();
  });
  it("Đạt nhưng nguy cơ Cao/Rất cao thì thành Không đạt", () => {
    expect(effectiveResult(mk("1.1.1", 1, "PASS", { risk: "HIGH" }))).toBe("FAIL");
  });
});

describe("xếp hạng (5.4)", () => {
  it("Tiêu chuẩn: Mức 1 đạt ≥80% và Không đạt ≤5% trên từng tiêu chuẩn", () => {
    const ok = [...many("1.1.1", 1, 20, 0), ...many("1.1.2", 1, 16, 0).concat(many("1.1.2", 1, 0, 4))]; // 16/20 = 80%, fail 20% => vượt 5%
    expect(rankHospital(ok).tier).toBe("NONE");
    const ok2 = [...many("1.1.1", 1, 19, 1), ...many("1.1.2", 1, 20, 0)]; // 95% đạt, 5% không đạt
    expect(rankHospital(ok2).tier).toBe("STANDARD");
  });
  it("Nâng cao: gộp Mức 1+2", () => {
    const items = [...many("1.1.1", 1, 10, 0), ...many("1.1.1", 2, 10, 0), ...many("1.1.2", 1, 10, 0), ...many("1.1.2", 2, 10, 0)];
    expect(rankHospital(items).tier).toBe("ADVANCED");
  });
  it("Xuất sắc: Mức 1+2 đạt 100% và Mức 3 ≥80%/≤5%", () => {
    const items = [...many("1.1.1", 1, 5, 0), ...many("1.1.1", 2, 5, 0), ...many("1.1.1", 3, 10, 0)];
    expect(rankHospital(items).tier).toBe("EXCELLENT");
    const l3bad = [...many("1.1.1", 1, 5, 0), ...many("1.1.1", 2, 5, 0), ...many("1.1.1", 3, 7, 3)];
    expect(rankHospital(l3bad).tier).toBe("ADVANCED");
  });
  it("Không đạt Cao/Rất cao chỉ làm tiêu chí đó Không đạt và được cảnh báo, không tự chặn mức", () => {
    const items = [...many("1.1.1", 1, 99, 0), mk("1.1.1", 1, "FAIL", { risk: "VERY_HIGH" })];
    const r = rankHospital(items);
    expect(r.tier).toBe("STANDARD");
    expect(r.perStandard[0].l1.fail).toBe(1);
    expect(r.highRiskWarnings).toEqual([{ standard: "1.1.1", count: 1 }]);
  });
  it("Đạt nhưng nguy cơ Cao bị tính Không đạt và vẫn vào tỷ lệ", () => {
    const items = [...many("1.1.1", 1, 9, 0), mk("1.1.1", 1, "PASS", { risk: "HIGH" })];
    const r = rankHospital(items);
    expect(r.perStandard[0].l1.fail).toBe(1);
    expect(r.tier).toBe("NONE");
    expect(r.highRiskWarnings[0].count).toBe(1);
  });
  it("còn chưa đánh giá thì kết quả là tạm tính; Không áp dụng không tính vào mẫu số", () => {
    const items = [...many("1.1.1", 1, 10, 0), mk("1.1.1", 1, null), mk("1.1.1", 1, "NA")];
    const r = rankHospital(items);
    expect(r.provisional).toBe(true);
    expect(r.pending).toBe(1);
    expect(r.perStandard[0].l1.applicable).toBe(11);
  });
  it("ngưỡng cấu hình được", () => {
    const items = many("1.1.1", 1, 9, 1);
    expect(rankHospital(items).tier).toBe("NONE");
    expect(rankHospital(items, { samplePass: 0.8, minPass: 0.8, maxFail: 0.1, excellentL3Pass: 0.8, excellentL3MaxFail: 0.05 }).tier).toBe("STANDARD");
  });
});
