import { describe, expect, it } from "vitest";
import { buildCoverage, RESULT_STATUSES } from "./bhyt-coverage";

describe("T17 – sáu trạng thái và độ phủ", () => {
  it("đủ 6 trạng thái, không trùng", () => { expect(new Set(RESULT_STATUSES).size).toBe(6); expect(RESULT_STATUSES).toContain("NOT_APPLICABLE"); });
  it("không có gì thiếu → coverage rỗng", () => {
    const c = buildCoverage({ rulesTotal: 238 });
    expect(c.reference_missing).toEqual([]); expect(c.insufficient_data).toEqual([]); expect(c.rules_reference_missing).toBe(0);
  });
  it("thiếu danh mục → REFERENCE_MISSING đếm theo mã quy tắc duy nhất; thiếu dữ liệu → INSUFFICIENT_DATA kèm lý do và số lượng", () => {
    const c = buildCoverage({ rulesTotal: 238, referenceGaps: [{ rule_codes: ["A", "B"], reason: "x" }, { rule_codes: ["B", "C"], reason: "y" }], unassessable: { interval: 3, age: 0 }, unknownDepartmentLines: 2,
      staffScope: { lines: 10, assessed: 4, notAssessed: 6, byReason: { PRACTITIONER_UNMAPPED: 5, TECHNIQUE_UNMAPPED: 1, IN_SCOPE: 4 }, referenceMissing: ["Thiếu danh mục phạm vi"] } });
    expect(c.rules_reference_missing).toBe(4);
    expect(c.insufficient_data.map((x) => x.key).sort()).toEqual(["department", "interval", "staff_scope:PRACTITIONER_UNMAPPED", "staff_scope:TECHNIQUE_UNMAPPED"]);
    expect(c.insufficient_data.find((x) => x.key === "interval")!.count).toBe(3);
  });
  it("giường: thiếu mã người bệnh/giờ/số lượng được nêu rõ", () => {
    const c = buildCoverage({ rulesTotal: 238, bed: { considered: 9, missingPatient: 2, missingTime: 1, badQuantity: 0, assessed: 6 } });
    expect(c.insufficient_data.map((x) => x.key)).toEqual(["bed:missing_patient", "bed:missing_time"]);
  });
});

import { mergeCoverage, mergeRisk, newCoverageAgg, newRiskAgg } from "./bhyt-coverage";
describe("cộng dồn nhiều phần", () => {
  it("gộp lý do thiếu tham chiếu trùng nội dung, cộng số lượng thiếu dữ liệu, cross_chunk không cộng nhân bội", () => {
    const a = newCoverageAgg();
    mergeCoverage(a, { reference_missing: [{ rule_codes: ["A"], reason: "x" }], insufficient_data: [{ key: "interval", count: 2, reason: "r" }, { key: "cross_chunk", count: 3, reason: "c" }] });
    mergeCoverage(a, { reference_missing: [{ rule_codes: ["A"], reason: "x" }], insufficient_data: [{ key: "interval", count: 5, reason: "r" }, { key: "cross_chunk", count: 3, reason: "c" }] });
    expect(a.reference_missing).toHaveLength(1); expect(a.insufficient_data.find((x) => x.key === "interval")!.count).toBe(7); expect(a.insufficient_data.find((x) => x.key === "cross_chunk")!.count).toBe(3);
  });
  it("cộng dồn tiền nguy cơ", () => { const r = newRiskAgg(); mergeRisk(r, { sum_all: 10, lower_bound: 8, undetermined: 1, overlap_lines: 1, independent_amount: 0, overlap_amount_max: 0, overlap_amount_sum: 0 }); mergeRisk(r, { sum_all: 5, lower_bound: 5 }); expect(r).toEqual({ sum_all: 15, lower_bound: 13, undetermined: 1, overlap_lines: 1, independent_amount: 0, overlap_amount_max: 0, overlap_amount_sum: 0 }); });
});
