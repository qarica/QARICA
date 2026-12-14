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
  it("không có phát hiện", () => { expect(aggregateRisk([])).toEqual({ by_rule: {}, sum_all: 0, lower_bound: 0, undetermined: 0, overlap_lines: 0, independent_amount: 0, overlap_amount_max: 0, overlap_amount_sum: 0, exact: true }); });
});

describe("định danh dòng nguồn ổn định + khoản độc lập/chồng lấn", () => {
  const d = (o: object) => ({ case_ref: "LK1", item_code: "X1", order_date: "2026-03-10", rule_code: "R1", amount_at_risk: 100, line_id: "R0.5-a", ...o });
  it("hai dòng độc lập cùng MA_LK+mã+ngày KHÔNG bị gộp khi có line_id khác nhau", () => {
    const r = aggregateRisk([d({ line_id: "R0.5-a" }), d({ line_id: "R0.6-b" })]);
    expect(r.lower_bound).toBe(200); expect(r.independent_amount).toBe(200); expect(r.overlap_lines).toBe(0);
  });
  it("nhiều quy tắc trên cùng một dòng → chồng lấn: giữ từng khoản gốc, tách max/sum", () => {
    const r = aggregateRisk([d({ rule_code: "A", amount_at_risk: 100 }), d({ rule_code: "B", amount_at_risk: 60 }), d({ line_id: "R0.9-z", rule_code: "A", amount_at_risk: 30 })]);
    expect(r.by_rule.A.amount).toBe(130); expect(r.by_rule.B.amount).toBe(60); expect(r.sum_all).toBe(190);
    expect(r.overlap_lines).toBe(1); expect(r.overlap_amount_max).toBe(100); expect(r.overlap_amount_sum).toBe(160); expect(r.independent_amount).toBe(30); expect(r.lower_bound).toBe(130); expect(r.exact).toBe(false);
  });
});

describe("duplicate findings from the same rule", () => {
  it("counts repeated positive amounts on one source line as overlap", () => {
    const r = aggregateRisk([d({ line_id: "line1" }), d({ line_id: "line1", amount_at_risk: 60 })]);
    expect(r.sum_all).toBe(160);
    expect(r.lower_bound).toBe(100);
    expect(r.independent_amount).toBe(0);
    expect(r.overlap_lines).toBe(1);
    expect(r.overlap_amount_sum).toBe(160);
    expect(r.exact).toBe(false);
    expect(r.by_rule.R1).toEqual({ count: 2, amount: 160 });
  });
  it("does not treat invalid negative amounts as a known zero", () => {
    const r = aggregateRisk([d({ amount_at_risk: -50 })]);
    expect(r.undetermined).toBe(1);
    expect(r.sum_all).toBe(0);
    expect(r.exact).toBe(false);
  });
});
