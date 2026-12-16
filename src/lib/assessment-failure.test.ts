import { describe, expect, it } from "vitest";
import { capaProblemStatement, capaTitle, isFailedCriterion } from "./assessment-failure";

describe("isFailedCriterion", () => {
  it("pass/fail results", () => {
    expect(isFailedCriterion({ leveled: "FAIL" })).toBe(true);
    expect(isFailedCriterion({ leveled: "PASS" })).toBe(false);
    expect(isFailedCriterion({ result: " Không  đạt " })).toBe(true);
    expect(isFailedCriterion({ result: "Đạt" })).toBe(false);
  });
  it("1-5 scale counts level 1 as failed", () => {
    expect(isFailedCriterion({ scale5: true, score: 1 })).toBe(true);
    expect(isFailedCriterion({ scale5: true, score: 2 })).toBe(false);
    expect(isFailedCriterion({ scale5: false, score: 1 })).toBe(false);
    expect(isFailedCriterion({ scale5: true, score: null })).toBe(false);
  });
});

describe("capa text", () => {
  it("builds a title and problem statement", () => {
    expect(capaTitle("A1.1", "Người bệnh được chỉ dẫn")).toBe("Khắc phục tiêu chí A1.1: Người bệnh được chỉ dẫn");
    expect(capaTitle("X", "a".repeat(300)).length).toBe(200);
    const s = capaProblemStatement({ roundCode: "ASSESSMENT-2026-0009", roundTitle: "Đợt 1", code: "A1.1", title: "Chỉ dẫn", resultText: "Mức 1", note: "thiếu biển" });
    expect(s).toContain("A1.1 - Chỉ dẫn");
    expect(s).toContain("ASSESSMENT-2026-0009 (Đợt 1)");
    expect(s).toContain("Nhận xét khi đánh giá: thiếu biển");
  });
});
