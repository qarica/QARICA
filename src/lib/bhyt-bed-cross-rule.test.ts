import { describe, expect, it } from "vitest";
import { runInpatientChecks, isBed, INPATIENT_RULE_LABEL } from "./bhyt-inpatient-rules";
import { runSharedBedChecks, runBedDailyTurnoverChecks } from "./bhyt-shared-bed";
import { guardAmounts } from "./bhyt-amount-guard";
import { aggregateRisk } from "./bhyt-risk-aggregate";
import type { ReviewLine } from "./bhyt-review-engine";

// Synthetic acceptance fixture only; no patient records.
const B = (line_id: string, extra: Partial<ReviewLine> = {}): ReviewLine => ({
  line_id, case_ref: "A", patient_code: "PA", department: "Khoa Noi",
  bed_code: "H.1.001", item_code: "BED", item_name: "Ngày giường bệnh",
  group_code: "15", icd: null, quantity: 1, unit_price: 200000, amount: 200000,
  order_date: "2026-12-10", order_at: "2026-12-10T00:00", result_at: "2026-12-10T12:00",
  pay_ratio: 100, benefit_rate: 80, ...extra
});
const assess = (rows: ReviewLine[]) => {
  const drafts = [...runInpatientChecks(rows), ...runSharedBedChecks(rows, isBed), ...runBedDailyTurnoverChecks(rows, isBed)]
    .filter(d => d.rule_code === "BED_MULTI_DEPT_DAY_OVER" || d.rule_code === "BED_SHARED_UNDERPAID_RATIO");
  return aggregateRisk(guardAmounts(drafts, rows).drafts);
};
describe("Bed acceptance: cross-rule monetary overlap", () => {
  it("tracks all 13 registered bed rules", () => {
    expect(Object.keys(INPATIENT_RULE_LABEL).filter(k => k.startsWith("BED_"))).toHaveLength(13);
  });
  it("does not label overlapping shared-bed and multi-department amounts as an exact total", () => {
    const rows = [
      B("A1"),
      B("A2", { department: "Khoa Ngoai", bed_code: "H.2.001", unit_price: 100000, amount: 100000, order_at: "2026-12-10T12:00", result_at: "2026-12-10T23:59" }),
      B("B1", { case_ref: "B", patient_code: "PB" })
    ];
    const r = assess(rows);
    expect(r.by_rule.BED_MULTI_DEPT_DAY_OVER.amount).toBe(150000);
    expect(r.by_rule.BED_SHARED_UNDERPAID_RATIO.amount).toBe(160000);
    expect(r.sum_all).toBe(310000);
    expect(r.lower_bound).toBe(230000);
    expect(r.independent_amount).toBe(130000);
    expect(r.overlap_lines).toBe(1);
    expect(r.exact).toBe(false);
    expect(assess([...rows].reverse())).toEqual(r);
  });
  it("keeps fragmented occupancy money undetermined instead of counting it as zero", () => {
    const rows = ["A","B"].flatMap(p => [
      B(p+"1", { case_ref:p, patient_code:p, quantity:0.5, amount:100000, order_at:"2026-12-10T08:00",result_at:"2026-12-10T11:00" }),
      B(p+"2", { case_ref:p, patient_code:p, quantity:0.5, amount:100000, order_at:"2026-12-10T11:00",result_at:"2026-12-10T14:00" })
    ]);
    const r = assess(rows);
    expect(r.by_rule.BED_SHARED_UNDERPAID_RATIO.count).toBe(4);
    expect(r.undetermined).toBe(4);
    expect(r.exact).toBe(false);
  });
});
