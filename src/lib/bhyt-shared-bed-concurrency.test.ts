import { describe, it, expect } from "vitest";
import { runSharedBedChecks } from "./bhyt-shared-bed";
import type { ReviewLine } from "./bhyt-review-engine";
const bed = (id: string, start: string, end: string): ReviewLine => ({
  case_ref:id, patient_code:id, department:"Synthetic", bed_code:"TEST-BED",
  item_code:"TEST", item_name:"Bed", icd:null, quantity:1, unit_price:100,
  amount:100, order_date:"2026-01-01", order_at:"2026-01-01T"+start,
  result_at:"2026-01-01T"+end, benefit_rate:100, pay_ratio:100
});
describe("shared bed simultaneous occupancy", () => {
  it("does not count sequential overlapping patients as triple occupancy", () => {
    const rows=[bed("a","00:00","23:00"),bed("b","01:00","07:00"),bed("c","12:00","18:00")];
    expect(runSharedBedChecks(rows,()=>true).find(f=>f.case_ref==="a")?.amount_at_risk).toBe(50);
  });
  it("retains triple occupancy when all three overlap for more than four hours", () => {
    const rows=[bed("a","00:00","23:00"),bed("b","01:00","09:00"),bed("c","02:00","08:00")];
    expect(runSharedBedChecks(rows,()=>true).find(f=>f.case_ref==="a")?.amount_at_risk).toBe(67);
  });
  it("excludes exactly four hours of overlap", () => {
    expect(runSharedBedChecks([bed("a","00:00","08:00"),bed("b","04:00","12:00")],()=>true)).toEqual([]);
  });
});
