import { describe, expect, it } from "vitest";
import { dedupeLineRisk } from "./bhyt-risk-dedupe";
const d = (rule: string, amount: number | null, over: Record<string, unknown> = {}) => ({ case_ref: "LK1", item_code: "X1", order_date: "2026-01-01", rule_code: rule, amount_at_risk: amount, description: "m", ...over });
describe("dedupeLineRisk", () => {
  it("cùng dòng vi phạm nhiều quy tắc chỉ tính tiền một lần (mức cao nhất)", () => {
    const out = dedupeLineRisk([d("A", 100), d("B", 300), d("C", 200)]);
    expect(out.map((x) => x.amount_at_risk)).toEqual([null, 300, null]);
    expect(out.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0)).toBe(300);
    expect(out[0].description).toContain("không cộng trùng");
  });
  it("khác dòng/khác ngày không bị gộp; XML cấp ca không bị ảnh hưởng", () => {
    const out = dedupeLineRisk([d("A", 100), d("A", 100, { item_code: "X2" }), d("A", 100, { order_date: "2026-01-02" }), d("XML_A", 50, { item_code: "XML1" }), d("XML_B", 50, { item_code: "XML1" })]);
    expect(out.map((x) => x.amount_at_risk)).toEqual([100, 100, 100, 50, 50]);
  });
  it("amount null/0 không làm mất tiền của quy tắc khác", () => {
    const out = dedupeLineRisk([d("A", null), d("B", 0), d("C", 80)]);
    expect(out.map((x) => x.amount_at_risk)).toEqual([null, 0, 80]);
  });
});
