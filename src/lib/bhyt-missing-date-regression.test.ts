import { describe, expect, it } from "vitest";
import { runChecks, type ReviewLine } from "./bhyt-review-engine";

const line = (order_date: string | null): ReviewLine => ({
  case_ref: "SYNTHETIC", department: null, icd: null,
  item_code: "TEST", item_name: "Synthetic service",
  quantity: 1, unit_price: 100, amount: 100, order_date,
});
const ctx = () => ({
  priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(),
});
describe("same-day duplicate evidence", () => {
  it("does not treat two missing dates as a shared date", () => {
    expect(runChecks([line(null), line(null)], ctx()).filter(f => f.rule_code === "DUPLICATE_ITEM")).toHaveLength(0);
  });
  it("retains duplicate screening for known matching dates", () => {
    expect(runChecks([line("2026-01-01"), line("2026-01-01")], ctx()).filter(f => f.rule_code === "DUPLICATE_ITEM")).toHaveLength(1);
  });
});
