import { describe, expect, it } from "vitest";
import { resolveCeiling, runChecks, type ResolverContext } from "./bhyt-review-engine";

let n = 0;
const L = (o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "khoa a", icd: null, item_code: "dv1", item_name: "DV 1", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-10", group_code: "2", _n: ++n, ...o });
const base = (o: Partial<ResolverContext> = {}): ResolverContext => ({ priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), ...o });
const codes = (lines: object[], ctx: ResolverContext) => runChecks(lines as never, ctx).map((f) => f.rule_code);

describe("T05 – giá trần theo ngày dịch vụ (không dùng decision_date, không chọn tùy tiện)", () => {
  const P = (from: string | null, to: string | null, price: number) => ({ from, to, price });
  const ctx = (periods: ReturnType<typeof P>[]) => ({ priceCeiling: new Map(), pricePeriods: new Map([["dv1", periods]]) });
  const two = [P("2026-01-01", "2026-02-28", 80), P("2026-03-01", null, 120)];
  it("trước / đúng ngày / sau ngày đổi giá", () => {
    expect(resolveCeiling(ctx(two), "dv1", "2026-02-28")).toBe(80);
    expect(resolveCeiling(ctx(two), "dv1", "2026-03-01")).toBe(120);
    expect(resolveCeiling(ctx(two), "dv1", "2026-06-01")).toBe(120);
    expect(resolveCeiling(ctx(two), "dv1", "2025-12-31")).toBeUndefined(); // trước mọi kỳ: không dùng giá mới cho hồ sơ cũ
  });
  it("hai giá khác nhau chồng lấn → không kết luận; cùng giá chồng lấn → dùng được", () => {
    expect(resolveCeiling(ctx([P("2026-01-01", null, 80), P("2026-02-01", null, 90)]), "dv1", "2026-03-01")).toBeUndefined();
    expect(resolveCeiling(ctx([P("2026-01-01", null, 80), P("2026-02-01", null, 80)]), "dv1", "2026-03-01")).toBe(80);
  });
  it("thiếu ngày hiệu lực + giá khác nhau → không chọn; thiếu ngày dịch vụ → không kết luận", () => {
    expect(resolveCeiling(ctx([P(null, null, 80), P("2026-01-01", null, 90)]), "dv1", "2026-03-01")).toBeUndefined();
    expect(resolveCeiling(ctx(two), "dv1", null)).toBeUndefined();
  });
  it("chạy rule: giá cao hơn mức đúng kỳ bị báo, mức kỳ cũ thì không; thiếu mã → không báo; giá 0 hợp lệ", () => {
    expect(codes([L({ unit_price: 100, order_date: "2026-02-10" })], base(ctx(two)))).toContain("PRICE_ABOVE_NQ");
    expect(codes([L({ unit_price: 100, order_date: "2026-03-10" })], base(ctx(two)))).not.toContain("PRICE_ABOVE_NQ");
    expect(codes([L({ item_code: "khac" })], base(ctx(two)))).not.toContain("PRICE_ABOVE_NQ");
    expect(codes([L({ unit_price: 5 })], base({ priceCeiling: new Map([["dv1", 0]]) }))).toContain("PRICE_ABOVE_NQ");
    expect(codes([L({ unit_price: 0 })], base({ priceCeiling: new Map([["dv1", 0]]) }))).not.toContain("PRICE_ABOVE_NQ");
  });
});

describe("T04 – duyệt kỹ thuật theo khoa có hiệu lực", () => {
  const ctx = (eff: string | null | undefined, depts = ["khoa a"]) => base({ approvedDepartments: new Map([["dv1", new Set(depts)]]), ...(eff === undefined ? {} : { approvalEffective: new Map([["dv1", new Map(depts.map((d) => [d, eff]))]]) }) });
  it("duyệt có hiệu lực sau ngày thực hiện → báo (nêu rõ ngày hiệu lực); đúng ngày/trước đó → không báo", () => {
    const f = runChecks([L({ order_date: "2026-03-10" })] as never, ctx("2026-04-01")).filter((x) => x.rule_code === "TECHNIQUE_NOT_APPROVED_FOR_DEPT");
    expect(f).toHaveLength(1); expect(f[0].description).toContain("2026-04-01");
    expect(codes([L({ order_date: "2026-04-01" })], ctx("2026-04-01"))).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
    expect(codes([L({ order_date: "2026-05-01" })], ctx("2026-04-01"))).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
  });
  it("bản ghi duyệt THIẾU ngày hiệu lực hoặc dòng thiếu ngày → không kết luận về hiệu lực", () => {
    expect(codes([L()], ctx(null))).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
    expect(codes([L({ order_date: null })], ctx("2026-04-01"))).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
  });
  it("khoa khác khoa được duyệt vẫn báo; danh mục duyệt không có mã → không báo", () => {
    expect(codes([L({ department: "khoa b" })], ctx("2026-01-01"))).toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
    expect(codes([L()], base())).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
  });
});
