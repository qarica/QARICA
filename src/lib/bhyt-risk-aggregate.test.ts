import { describe, expect, it } from "vitest";
import { aggregateRisk } from "./bhyt-risk-aggregate";

const d = (o: object) => ({ case_ref: "LK1", item_code: "A", order_date: "2026-03-01", rule_code: "R1", amount_at_risk: 100, ...o });
describe("T14 – tổng hợp tiền nguy cơ giữ số gốc", () => {
  it("một dòng vi phạm nhiều quy tắc: số từng quy tắc giữ nguyên, tổng cộng-thẳng và cận dưới tách riêng, không khẳng định số chắc chắn", () => {
    const r = aggregateRisk([d({ amount_at_risk: 100 }), d({ rule_code: "R2", amount_at_risk: 60 })]);
    expect(r.by_rule).toEqual({ R1: { count: 1, amount: 100 }, R2: { count: 1, amount: 60 } });
    expect(r.sum_all).toBe(160); expect(r.lower_bound).toBe(100); expect(r.overlap_lines).toBe(1); expect(r.exact).toBe(false);
  });
  it("các dòng độc lập: tổng = cận dưới, chắc chắn", () => {
    const r = aggregateRisk([d({}), d({ item_code: "B", rule_code: "R2", amount_at_risk: 50 }), d({ order_date: "2026-03-02", amount_at_risk: 10 })]);
    expect(r.sum_all).toBe(160); expect(r.lower_bound).toBe(160); expect(r.exact).toBe(true);
  });
  it("tiền chưa xác định (null) đếm riêng, không bị coi là 0 chắc chắn", () => {
    const r = aggregateRisk([d({}), d({ item_code: "B", amount_at_risk: null })]);
    expect(r.undetermined).toBe(1); expect(r.sum_all).toBe(100); expect(r.exact).toBe(false);
  });
  it("phát hiện cấp ca (XML*) không tham gia chồng lấn; hai ca cùng mã khác ca không gộp", () => {
    const r = aggregateRisk([d({ item_code: "XML1", rule_code: "X1" }), d({ item_code: "XML1", rule_code: "X2", amount_at_risk: 5 }), d({ case_ref: "LK2" })]);
    expect(r.overlap_lines).toBe(0); expect(r.lower_bound).toBe(205);
  });
  it("không có phát hiện", () => { expect(aggregateRisk([])).toEqual({ by_rule: {}, sum_all: 0, lower_bound: 0, undetermined: 0, overlap_lines: 0, exact: true }); });
});
