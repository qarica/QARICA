import { describe, expect, it } from "vitest";
import { guardAmounts } from "./bhyt-amount-guard";
const d = (line_id: string | null, amount_at_risk: number | null, rule_code = "PRICE_ABOVE_NQ") => ({ line_id, amount_at_risk, description: "x", rule_code }) as never;
const A = (x: any) => x.amount_at_risk;
describe("guardAmounts", () => {
  const lines = [{ line_id: "L1", amount: 100 }, { line_id: "L2", amount: 50 }, { line_id: "L3", amount: null }, { line_id: "D", amount: 10 }, { line_id: "D", amount: 10 }] as never;
  it("vượt thành tiền dòng → null có lý do (KHÔNG cắt về thành tiền dòng)", () => {
    const r = guardAmounts([d("L1", 300), d("L2", 50), d("L1", 100.4)], lines);
    expect(A(r.drafts[0])).toBeNull(); expect((r.drafts[0] as any).description).toContain("vượt thành tiền");
    expect(A(r.drafts[1])).toBe(50); expect(A(r.drafts[2])).toBe(100.4); // trong dung sai 0,5
    expect(r.exceeded).toBe(1); expect(r.byRule.PRICE_ABOVE_NQ).toBe(1);
  });
  it("NaN/Infinity/âm → null, không thành 0", () => {
    const r = guardAmounts([d("L1", NaN), d("L1", -5), d("L1", Infinity)], lines);
    expect(r.invalid).toBe(3); expect(r.drafts.every((x) => A(x) === null)).toBe(true);
  });
  it("dòng nguồn không tìm thấy / thiếu thành tiền / trùng line_id → null (không giữ số thiếu căn cứ)", () => {
    const r = guardAmounts([d("ZZ", 9), d("L3", 9), d("D", 9)], lines);
    expect(r.unverifiable).toBe(3); expect(r.drafts.every((x) => A(x) === null)).toBe(true);
  });
  it("phát hiện cấp ca (không line_id) và quy tắc liên người bệnh không bị giới hạn bởi dòng neo", () => {
    const r = guardAmounts([d(null, 999), d("L1", 999, "BED_SHARED_UNDERPAID_RATIO")], lines);
    expect(A(r.drafts[0])).toBe(999); expect(A(r.drafts[1])).toBe(999); expect(r.exceeded + r.unverifiable).toBe(0);
  });
  it("tiền null giữ nguyên null", () => { expect(A(guardAmounts([d("L1", null)], lines).drafts[0])).toBeNull(); });
  it("dòng không thanh toán theo phí dịch vụ (MA_PTTT ≠ 1) → tiền nguy cơ null; MA_PTTT=1 hoặc thiếu giữ nguyên", () => {
    const mk = (id: string) => d(id, 50);
    const lines = [{ line_id: "1", amount: 100, pay_method: "2" }, { line_id: "2", amount: 100, pay_method: "1" }, { line_id: "3", amount: 100, pay_method: null }] as never;
    const r = guardAmounts([mk("1"), mk("2"), mk("3")], lines);
    expect(r.drafts.map(A)).toEqual([null, 50, 50]);
    expect(r.nonFeeForService).toBe(1);
  });
});


describe("safe monetary range", () => {
  it("rejects unsafe finite amounts even for case-level and cross-patient findings", () => {
    const bad = Number.MAX_SAFE_INTEGER + 1;
    const r = guardAmounts([d(null, bad), d("L1", bad, "BED_SHARED_UNDERPAID_RATIO"), d("L1", bad)], [{ line_id: "L1", amount: bad }] as never);
    expect(r.invalid).toBe(3);
    expect(r.drafts.every(x => A(x) === null)).toBe(true);
  });
  it("does not treat unsafe source amount as a valid cap", () => {
    const r = guardAmounts([d("L1", 100)], [{ line_id: "L1", amount: Number.MAX_SAFE_INTEGER + 1 }] as never);
    expect(r.unverifiable).toBe(1);
    expect(A(r.drafts[0])).toBeNull();
  });
});
