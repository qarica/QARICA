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

describe("T04 – phân biệt các lý do không kết luận về phê duyệt kỹ thuật/giá", () => {
  const L = (o: object) => ({ case_ref: "LK1", patient_code: "P1", department: "khoa a", icd: null, item_code: "03.0001", item_name: "Kỹ thuật", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-10", group_code: "8", ...o });
  const run = (lines: object[], ctx: object) => { const diag: Record<string, number> = {}; const f = runChecks(lines as never, { priceCeiling: new Map([["khac", 1]]), icdRules: new Map(), approvedDepartments: new Map(), diag, ...ctx } as never); return { diag, rules: f.map((x) => x.rule_code) }; };
  it("danh mục chưa nạp ≠ không có trong danh mục cơ sở (tầng 1, có tiền) ≠ chưa gán cho khoa (tầng 2, không tiền)", () => {
    expect(run([L({})], {}).diag).toEqual({ tech_catalog_empty: 1 });
    const t1 = run([L({ amount_basis: "BH", benefit_rate: 80 })], { approvedDepartments: new Map([["khac", new Set(["khoa a"])]]) });
    expect(t1.rules).toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT"); expect(t1.diag).toEqual({});
    const r = run([L({})], { approvedDepartments: new Map([["03.0001", new Set(["khoa b"])]]) });
    expect(r.rules).toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT"); expect(r.diag).toEqual({});
  });
  it("thiếu MA_KHOA XML3 → lỗi dữ liệu (không quy là chưa duyệt); khoa chưa cấu hình / thiếu ngày hiệu lực → đếm riêng, không kết luận", () => {
    const ap = new Map([["03.0001", new Set(["khoa a"])]]);
    expect(run([L({ department: null })], { approvedDepartments: ap }).rules).toEqual(["TECHNIQUE_NOT_APPROVED_FOR_DEPT"]);
    expect(run([L({ exec_department_raw: "K99", exec_department: null })], { approvedDepartments: ap }).diag).toEqual({ tech_dept_missing: 1 });
    expect(run([L({ order_date: null })], { approvedDepartments: ap, approvalEffective: new Map([["03.0001", new Map([["khoa a", "2026-01-01"]])]]) }).diag).toEqual({ tech_service_date_missing: 1 });
    const r = run([L({})], { approvedDepartments: ap, approvalEffective: new Map([["03.0001", new Map([["khoa a", null]])]]) });
    expect(r.diag).toEqual({ tech_approval_date_missing: 1 }); expect(r.rules).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
  });
  it("thuốc (nhóm 4) không bị tính là 'kỹ thuật không có trong danh mục'", () => {
    expect(run([L({ group_code: "4" })], { approvedDepartments: new Map([["khac", new Set(["khoa a"])]]) }).diag).toEqual({});
  });
  it("giá: danh mục chưa nạp ≠ nhiều mức mâu thuẫn/thiếu kỳ", () => {
    expect(run([L({})], { priceCeiling: new Map() }).diag.price_catalog_empty).toBe(1);
    const pp = new Map([["03.0001", [{ from: "2026-01-01", to: null, price: 90 }, { from: "2026-02-01", to: null, price: 80 }]]]);
    expect(run([L({})], { pricePeriods: pp, priceCeiling: new Map([["03.0001", 90]]) }).diag.price_conflict_or_undated).toBe(1);
  });
});
