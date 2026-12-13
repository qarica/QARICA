import { describe, expect, it } from "vitest";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { bedsAtDay, type BedRow } from "./bhyt-department-codes";

const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa A", icd: null, item_code: "B1", item_name: "Ngày giường bệnh", group_code: "15", quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-10", pay_ratio: 100, ordering_staff: null, performing_staff: null, ...o });
const run = (l: object[], ctx = {}) => runInpatientChecks(l as never, ctx as never);
const rules = (l: object[], ctx = {}) => run(l, ctx).map((f) => f.rule_code);

describe("BED_MULTI_DEPT_DAY_OVER — TT 39/2024 Điều 4c khoản 2", () => {
  it("2 khoa cùng ngày, mỗi khoa tính trọn 1 ngày → vượt; tiền nguy cơ = phần vượt ½(giá cao + giá thấp)", () => {
    const f = run([L({}), L({ department: "Khoa B", unit_price: 100000 })]).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBe(150000); // 300000 − ½(200000+100000)
  });
  it("mỗi khoa 0,5 ngày (hoặc tỷ lệ 50) → hợp lệ", () => {
    expect(rules([L({ quantity: 0.5 }), L({ department: "Khoa B", quantity: 0.5, unit_price: 100000 })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({ pay_ratio: 50 }), L({ department: "Khoa B", pay_ratio: 50, unit_price: 100000 })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
  });
  it("khoa thứ ba số lượng 0 (ba khoa: cao nhất & thấp nhất 0,5) → hợp lệ", () => {
    expect(rules([L({ quantity: 0.5, unit_price: 300000 }), L({ department: "Khoa B", quantity: 0, unit_price: 200000 }), L({ department: "Khoa C", quantity: 0.5, unit_price: 100000 })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
  });
  it("thiếu tỷ lệ/đơn giá, dòng nhiều ngày, một khoa, băng ca → không kết luận", () => {
    expect(rules([L({}), L({ department: "Khoa B", pay_ratio: null })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({}), L({ department: "Khoa B", unit_price: null })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({ quantity: 3 }), L({ department: "Khoa B" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({}), L({ order_date: "2026-12-11", department: "Khoa B" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER"); // khác ngày
    expect(rules([L({}), L({ department: "Khoa A", item_code: "B2" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER"); // cùng một khoa
    expect(rules([L({}), L({ department: "Khoa B", bed_code: "K001" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
  });
});

describe("công suất giường theo kỳ hiệu lực", () => {
  const rows: BedRow[] = [{ dept: "a", beds: 1, from: null, to: "2026-12-10" }, { dept: "a", beds: 5, from: "2026-12-11", to: null }];
  it("bedsAtDay chọn dòng hiệu lực tại ngày; không có cấu hình → null", () => {
    expect(bedsAtDay(rows, "a", "2026-12-10")).toBe(1);
    expect(bedsAtDay(rows, "a", "2026-12-12")).toBe(5);
    expect(bedsAtDay(rows, "khoa b", "2026-12-12")).toBeNull();
    expect(bedsAtDay([{ dept: "x", beds: 2, from: "2027-01-01", to: null }], "x", "2026-12-01")).toBeNull();
  });
  it("2 người/1 giường vượt công suất ở kỳ cũ nhưng không vượt ở kỳ mới", () => {
    const two = (day: string) => [L({ order_date: day }), L({ order_date: day, case_ref: "LK2", patient_code: "BN2" })];
    const bedsAt = (d: string, day: string) => bedsAtDay(rows, d, day);
    expect(rules(two("2026-12-10"), { bedsAt })).toContain("BED_OVER_CAPACITY");
    expect(rules(two("2026-12-12"), { bedsAt })).not.toContain("BED_OVER_CAPACITY");
    // khoa chưa có cấu hình giường tại ngày đó → không kết luận
    expect(rules([L({ department: "Khoa Z" }), L({ department: "Khoa Z", case_ref: "LK2", patient_code: "BN2" })], { bedsAt })).not.toContain("BED_OVER_CAPACITY");
  });
});
