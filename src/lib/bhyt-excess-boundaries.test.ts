import { describe, expect, it } from "vitest";
import { allocateIntegral, excessByLine } from "./bhyt-excess";
import type { ReviewLine } from "./bhyt-review-engine";

describe("excess monetary input boundaries", () => {
  const line = (amount: number | null, unit_price: number | null, quantity = 2) => ({ amount, unit_price, quantity }) as ReviewLine;
  it("does not invent or accept negative/nonfinite amounts", () => {
    for (const amount of [-1, Infinity, NaN]) expect(excessByLine([line(amount, 100)], 1)[0].amount).toBeNull();
    expect(excessByLine([line(null, -100)], 1)[0].amount).toBeNull();
    expect(excessByLine([line(null, 100)], 1)[0].amount).toBe(100);
    expect(excessByLine([line(200, 100)], 1)[0].amount).toBe(100);
  });
  it("rejects invalid allowances", () => {
    for (const allowed of [-1, NaN, Infinity]) expect(excessByLine([line(200, 100)], allowed)).toEqual([]);
  });
  it("rejects invalid allocation inputs before arithmetic", () => {
    const x = { key: "a", weight: 5, cap: 10 };
    for (const total of [-0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) expect(allocateIntegral(total, [x])).toBeNull();
    for (const v of [-1, NaN, Infinity]) {
      expect(allocateIntegral(5, [{ ...x, cap: v }])).toBeNull();
      expect(allocateIntegral(5, [{ ...x, weight: v }])).toBeNull();
    }
    expect(allocateIntegral(5, [x, x])).toBeNull();
  });
  it("conserves valid total and resolves ties by key", () => {
    expect(allocateIntegral(5, [{key:"b",weight:5,cap:10},{key:"a",weight:5,cap:10}])).toEqual([2,3]);
    expect(allocateIntegral(21, [{key:"a",weight:5,cap:10},{key:"b",weight:5,cap:10}])).toBeNull();
  });
});
