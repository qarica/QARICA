import { describe, expect, it } from "vitest";
import { guardAmounts } from "./bhyt-amount-guard";
const d = (line_id: string | null, amount_at_risk: number | null) => ({ line_id, amount_at_risk, description: "x" }) as never;
describe("guardAmounts", () => {
  const lines = [{ line_id: "L1", amount: 100 }, { line_id: "L2", amount: 50 }] as never;
  it("cắt về thành tiền dòng và ghi chú", () => {
    const r = guardAmounts([d("L1", 300), d("L2", 50)], lines);
    expect(r.clamped).toBe(1); expect((r.drafts[0] as any).amount_at_risk).toBe(100); expect((r.drafts[0] as any).description).toContain("giới hạn");
    expect((r.drafts[1] as any).amount_at_risk).toBe(50);
  });
  it("NaN/âm → null, không thành 0", () => {
    const r = guardAmounts([d("L1", NaN), d("L1", -5)], lines);
    expect(r.invalid).toBe(2); expect(r.drafts.every((x: any) => x.amount_at_risk === null)).toBe(true);
  });
  it("không có dòng nguồn / cấp ca → giữ nguyên", () => {
    const r = guardAmounts([d(null, 999), d("ZZ", 999), d("L1", null)], lines);
    expect(r.clamped).toBe(0); expect((r.drafts[0] as any).amount_at_risk).toBe(999);
  });
});
