import { describe, expect, it } from "vitest";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { bedsAtDay, type BedRow } from "./bhyt-department-codes";

const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa A", icd: null, item_code: "B1", item_name: "Ngày giường bệnh", group_code: "15", quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-10", pay_ratio: 100, ordering_staff: null, performing_staff: null, ...o });
const run = (l: object[], ctx = {}) => runInpatientChecks(l as never, ctx as never);
const rules = (l: object[], ctx = {}) => run(l, ctx).map((f) => f.rule_code);

describe("BED_MULTI_DEPT_DAY_OVER — TT 39/2024 Điều 4c khoản 2", () => {
  it("2 khoa cùng ngày, mỗi khoa tính trọn 1 ngày → vượt; tiền nguy cơ = phần vượt ½(giá cao + giá thấp)", () => {
    const f = run([L({}), L({ department: "Khoa B", unit_price: 100000 })]).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
    expect(f).toHaveLength(2); // một finding cho mỗi dòng giường của ngày
    expect(f.map((x) => x.amount_at_risk)).toEqual([100000, 50000]); // thành tiền − ½ đơn giá từng khoa
    expect(f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0)).toBe(150000); // 300000 − ½(200000+100000)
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

describe("BED_MULTI_DEPT_DAY_OVER — ≥ 3 khoa: chỉ khoa nằm > 4 giờ được xét cao nhất/thấp nhất", () => {
  const T = (dept: string, price: number, from: string, to: string, extra = {}) => L({ department: dept, unit_price: price, quantity: 1, order_at: `2026-12-10T${from}`, result_at: `2026-12-10T${to}`, ...extra });
  const get = (ls: object[]) => run(ls).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
  const sum = (f: { amount_at_risk: number | null }[]) => f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0);
  it("biết giờ: khoa nằm ≤ 4 giờ bị loại khỏi cao nhất/thấp nhất → mức cho phép đúng, tiền nguy cơ chắc chắn", () => {
    // A 300k (06–12 = 6h), B 100k (12–14 = 2h, loại), C 200k (14–24 = 10h) → cho phép ½(300+200)=250k; đề nghị 3 dòng đầy đủ = 600k
    const f = get([T("A", 300000, "06:00", "12:00"), T("B", 100000, "12:00", "14:00"), T("C", 200000, "14:00", "23:59")]);
    expect(f).toHaveLength(3); expect(sum(f)).toBe(350000); expect(f.every((x) => x.risk_level === "MEDIUM" && (x.amount_at_risk ?? 0) > 0)).toBe(true); // tổng đúng theo luật; chia dòng theo tỷ lệ
  });
  it("thiếu giờ: không tính tiền khi mức vượt phụ thuộc khoa nào > 4 giờ (không đủ điều kiện xác định vi phạm chắc chắn)", () => {
    const f = get([L({ department: "A", unit_price: 300000 }), L({ department: "B", unit_price: 200000 }), L({ department: "C", unit_price: 100000 })]);
    // đề nghị 600k > ½(300+100)=200k; mức cho phép lớn nhất có thể = 300k (nếu chỉ A > 4h) → vẫn vượt chắc chắn 300k
    expect(f).toHaveLength(3); expect(sum(f)).toBe(300000);
    // đề nghị 300k: vượt mức mặc định (200k) nhưng không vượt mức tối đa có thể (300k) → cần đối chiếu giờ, không tính tiền
    const g = get([L({ department: "A", unit_price: 300000, quantity: 1 }), L({ department: "B", unit_price: 100000, quantity: 0 }), L({ department: "C", unit_price: 100000, quantity: 0 })]);
    expect(g).toHaveLength(1);
    expect(g.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("hai khoa: không cần điều kiện giờ", () => {
    expect(sum(get([L({ department: "A", unit_price: 300000 }), L({ department: "B", unit_price: 100000 })]))).toBe(200000);
  });
});

describe("BED_SURGICAL_PRICE_OVER_10_DAYS — TT 39/2024 Điều 4c khoản 3", () => {
  const S = (d: string) => L({ item_code: "PT1", item_name: "Phẫu thuật cắt túi mật", group_code: "8", order_date: d, quantity: 1, unit_price: 5000000, amount: 5000000, department: "Ngoại" });
  const B = (d: string, name = "Ngày giường bệnh Ngoại khoa loại 2", dept = "Ngoại") => L({ item_code: "B-NK2", item_name: name, order_date: d, department: dept, order_at: undefined });
  const has = (ls: object[]) => rules(ls).includes("BED_SURGICAL_PRICE_OVER_10_DAYS");
  it("giường ngoại khoa từ ngày mổ + 11 → cảnh báo (cả khi chuyển sang khoa nội); chưa tính tiền", () => {
    expect(has([S("2026-12-01"), B("2026-12-05"), B("2026-12-12")])).toBe(true);
    const f = run([S("2026-12-01"), B("2026-12-12", "Ngày giường bệnh Ngoại khoa loại 2", "Thận tiết niệu")]).filter((x) => x.rule_code === "BED_SURGICAL_PRICE_OVER_10_DAYS");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].risk_level).toBe("LOW");
  });
  it("trong 10 ngày (kể cả ngày mổ + 10: cách đếm không chắc chắn) → không báo", () => {
    expect(has([S("2026-12-01"), B("2026-12-02"), B("2026-12-11")])).toBe(false);
  });
  it("giường nội khoa sau 10 ngày, hoặc không có dòng phẫu thuật (mổ ở cơ sở khác), hoặc phẫu thuật mới → không báo", () => {
    expect(has([S("2026-12-01"), B("2026-12-20", "Ngày giường bệnh Nội khoa loại 2")])).toBe(false);
    expect(has([B("2026-12-20")])).toBe(false);
    expect(has([S("2026-12-01"), S("2026-12-15"), B("2026-12-20")])).toBe(false);
  });
  it("thủ thuật (MA_NHOM 18) hoặc mã nhóm trống KHÔNG được coi là phẫu thuật", () => {
    const T = (g: string | undefined) => L({ item_code: "PT1", item_name: "Phẫu thuật nội soi cắt polyp", group_code: g, order_date: "2026-12-01", quantity: 1, unit_price: 1000000, amount: 1000000, department: "Ngoại" });
    expect(has([T("18"), B("2026-12-20")])).toBe(false);
    expect(has([T(undefined), B("2026-12-20")])).toBe(false);
    expect(has([T("8"), B("2026-12-20")])).toBe(true);
  });
});

describe("BED_SURGICAL_PRICE_BEFORE_SURGERY / NO_PROCEDURE — TT 39/2024 Điều 4c khoản 14, 3", () => {
  const S = (d: string, g = "8") => L({ item_code: "PT1", item_name: "Phẫu thuật cắt túi mật", group_code: g, order_date: d, quantity: 1, unit_price: 5000000, amount: 5000000, department: "Ngoại" });
  const B = (d: string) => L({ item_code: "B-NK2", item_name: "Ngày giường bệnh Ngoại khoa loại 2", group_code: "15", order_date: d, department: "Ngoại", order_at: undefined });
  it("giường ngoại khoa trước ngày mổ → báo (không tính tiền); đúng ngày mổ hoặc sau → không", () => {
    const f = run([S("2026-12-05"), B("2026-12-03"), B("2026-12-05"), B("2026-12-06")]).filter((x) => x.rule_code === "BED_SURGICAL_PRICE_BEFORE_SURGERY");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
    expect(rules([S("2026-12-05"), B("2026-12-05"), B("2026-12-06")])).not.toContain("BED_SURGICAL_PRICE_BEFORE_SURGERY");
  });
  it("thủ thuật (18) không được coi là phẫu thuật cho mốc trước mổ", () => {
    expect(rules([S("2026-12-05", "18"), B("2026-12-03")])).not.toContain("BED_SURGICAL_PRICE_BEFORE_SURGERY");
  });
  it("giường ngoại khoa không có phẫu thuật/thủ thuật (đã phân loại) → báo; có thủ thuật → không; không có mã nhóm → không kết luận", () => {
    expect(rules([B("2026-12-03"), L({ item_code: "X", item_name: "Xét nghiệm công thức máu", group_code: "1", order_date: "2026-12-03" })])).toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
    expect(rules([S("2026-12-03", "18"), B("2026-12-04")])).not.toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
    expect(rules([L({ item_code: "B", item_name: "Ngày giường bệnh Ngoại khoa loại 2", group_code: undefined, order_date: "2026-12-03", department: "Ngoại", order_at: undefined })])).not.toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
  });
});

describe("BED_MULTI_DEPT_DAY_OVER — qua guard + bằng chứng (3 khoa, đủ giờ)", () => {
  it("tiền theo từng dòng không bị guard xóa, tổng = phần vượt của ngày; bằng chứng hợp lệ", async () => {
    const { guardAmounts } = await import("./bhyt-amount-guard");
    const { EvidenceRecorder, validateEvidence } = await import("./bhyt-rule-evidence");
    const T = (id: string, dept: string, price: number, from: string, to: string) => L({ line_id: id, department: dept, unit_price: price, amount: price, quantity: 1, order_at: `2026-12-10T${from}`, result_at: `2026-12-10T${to}` });
    const ls = [T("1", "A", 300000, "00:00", "08:00"), T("2", "B", 100000, "08:00", "10:00"), T("3", "C", 200000, "10:00", "23:59")];
    const rec = new EvidenceRecorder();
    const f = runInpatientChecks(ls as never, {} as never, rec).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
    const g = guardAmounts(f, ls as never);
    expect(g.exceeded).toBe(0);
    // A 8h, B 2h (loại), C ~14h → cho phép ½(300+200)=250k; đề nghị 600k → vượt 350k
    expect(g.drafts.reduce((n, d) => n + (d.amount_at_risk ?? 0), 0)).toBe(350000);
    const ev = rec.finalize(f)["BED_MULTI_DEPT_DAY_OVER"];
    expect(ev.evaluated).toBe(3); expect(ev.failed).toBe(3);
    expect(validateEvidence(ev)).toBeNull();
  });
});
