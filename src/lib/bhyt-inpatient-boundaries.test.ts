import { describe, expect, it } from "vitest";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import type { ReviewLine } from "./bhyt-review-engine";

const bed = (o: Partial<ReviewLine> = {}) => ({ case_ref: "A", item_code: "G1", item_name: "Giường nội khoa", department: "Nội", quantity: 2, unit_price: 100000, amount: 200000, amount_basis: "BH", pay_ratio: 100, order_date: "2026-01-03", admit_date: "2026-01-01", discharge_date: "2026-01-03", ...o }) as ReviewLine;
const findings = (lines: ReviewLine[], code: string) => runInpatientChecks(lines).filter(f => f.rule_code === code);
describe("inpatient monetary and date boundaries", () => {
  it("does not calculate excess for reversed or invalid calendar days", () => {
    for (const admit_date of ["2026-02-30", "2026-01-05"]) expect(findings([bed({admit_date})], "BED_STATISTICAL_EXCESS")).toEqual([]);
  });
  it("does not accept invalid folding-bed ratios", () => {
    for (const pay_ratio of [101, Infinity, -1, NaN]) expect(findings([bed({bed_code:"K.1", pay_ratio})], "BED_FOLDING_FULL_PRICE")).toEqual([]);
  });
  it("does not calculate statistical excess from missing or invalid price/ratio", () => {
    const f = findings([bed({quantity: 20, pay_ratio: null})], "BED_STATISTICAL_EXCESS");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    const g = findings([bed({quantity: 20, unit_price: Infinity})], "BED_STATISTICAL_EXCESS");
    expect(g).toHaveLength(1);
    expect(g[0].amount_at_risk).toBeNull();
  });
});

 describe("multi-department eligible price ceiling", () => {
  const line = (department: string, unit_price: number, start: string, end: string, pay_ratio: number) => bed({ department, item_code: department, line_id: department, quantity: 1, unit_price, pay_ratio, order_at: `2026-01-03T${start}`, result_at: `2026-01-03T${end}` });
  it("does not skip excess when expensive department stayed exactly four hours", () => {
    const lines = [line("Nội", 100000, "00:00", "08:00", 50), line("Ngoại", 200000, "08:00", "16:00", 50), line("Hồi sức", 500000, "16:00", "20:00", 20)];
    const result = findings(lines, "BED_MULTI_DEPT_DAY_OVER");
    expect(result.reduce((sum, f) => sum + (f.amount_at_risk ?? 0), 0)).toBe(100000);
  });
  it("does not flag a claim at the eligible price ceiling", () => {
    const lines = [line("Nội", 100000, "00:00", "08:00", 50), line("Ngoại", 200000, "08:00", "16:00", 50), line("Hồi sức", 500000, "16:00", "20:00", 0)];
    expect(findings(lines, "BED_MULTI_DEPT_DAY_OVER")).toEqual([]);
  });
});
