import { describe, expect, it } from "vitest";
import { classifyResult, isRoundType, roundResultLabel, roundTypeLabel, summarizeRoundResults } from "./assessment-round-summary";

describe("tổng hợp kết quả đợt tự đánh giá", () => {
  it("nhận đúng các kiểu kết quả đang lưu thật", () => {
    expect(classifyResult({ leveled_result: "PASS" })).toBe("PASS");
    expect(classifyResult({ leveled_result: "FAIL", result: "Không đạt" })).toBe("FAIL");
    expect(classifyResult({ result: "Đạt" })).toBe("PASS");
    expect(classifyResult({ result: "Không đạt" })).toBe("FAIL");
    expect(classifyResult({ result: "DAT" })).toBe("PASS");
    expect(classifyResult({ result: "KHONG_DAT" })).toBe("FAIL");
    expect(classifyResult({ result: "Mức 4", score: 4 })).toBe("LEVEL");
    expect(classifyResult({ result: "Không áp dụng" })).toBe("NA");
    expect(classifyResult({ result: "Không đánh giá năm 2025" })).toBe("NA");
    expect(classifyResult({ result: null, score: "3.5" })).toBe("SCORED");
    expect(classifyResult({ result: null, score: null })).toBeNull();
  });
  it("cột Kết quả không còn luôn 'Chưa có kết quả'", () => {
    expect(roundResultLabel(summarizeRoundResults([]))).toEqual({ label: "Chưa có kết quả", tone: "slate" });
    expect(roundResultLabel(summarizeRoundResults([{ result: "Đạt" }, { leveled_result: "FAIL" }]))).toEqual({ label: "1 Đạt · 1 Không đạt", tone: "amber" });
    expect(roundResultLabel(summarizeRoundResults([{ result: "Mức 3" }, { result: "Mức 5" }, { result: "Không đánh giá năm 2025" }])).label).toBe("2 tiêu chí đã có mức · 1 không áp dụng");
    expect(roundResultLabel(summarizeRoundResults([{ score: 4 }])).label).toBe("1 tiêu chí đã chấm điểm");
    expect(roundResultLabel(summarizeRoundResults([{ result: "Đạt" }]))).toEqual({ label: "1 Đạt · 0 Không đạt", tone: "green" });
  });
});

describe("loại đợt", () => {
  it("chỉ nhận mã trong danh mục, hiển thị nhãn tiếng Việt", () => {
    expect(isRoundType("PERIODIC")).toBe(true);
    expect(isRoundType("Tự đánh giá")).toBe(false);
    expect(isRoundType(".")).toBe(false);
    expect(roundTypeLabel("SYT_OFFICIAL")).toBe("Sở Y tế đánh giá");
    expect(roundTypeLabel("Tự đánh giá")).toBe("Tự đánh giá");
    expect(roundTypeLabel(null)).toBe("");
  });
});
