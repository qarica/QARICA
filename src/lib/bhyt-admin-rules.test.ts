import { describe, expect, it } from "vitest";
import { dropDuplicateExamCapacity, runAdminChecks } from "./bhyt-admin-rules";

let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "K1", icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const rules = (l: object[]) => runAdminChecks(l as never).map((f) => f.rule_code);

describe("PL9 hành chính", () => {
  it("ngoại trú chỉ có công khám; có thuốc hoặc loại KCB khác thì không báo", () => {
    expect(rules([L("Khám bệnh", { visit_type: "02" })])).toEqual(["ADMIN_OUTPATIENT_EXAM_ONLY"]);
    expect(rules([L("Khám bệnh", { visit_type: "02" }), L("Paracetamol 500mg", { visit_type: "02" })])).toEqual([]);
    expect(rules([L("Khám bệnh", { visit_type: "01" })])).toEqual([]);
  });
  it("một người thực hiện cùng thời điểm cho hai người bệnh", () => {
    // Người bệnh khác nhau xác định bằng mã người bệnh (MA_BN), không bằng MA_LK.
    const o = { performing_staff: "BS A", exec_at: "2026-03-01T08:30" };
    expect(rules([L("Siêu âm ổ bụng", { ...o, case_ref: "A", patient_code: "BN_A" }), L("Siêu âm tim", { ...o, case_ref: "B", patient_code: "BN_B" })])).toEqual(["ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"]);
    expect(rules([L("Siêu âm ổ bụng", { ...o, case_ref: "A", patient_code: "BN_A" }), L("Siêu âm tim", { ...o, case_ref: "A", patient_code: "BN_A" })])).toEqual([]);
    expect(rules([L("Siêu âm ổ bụng", { ...o, case_ref: "A", patient_code: "BN_A" }), L("Siêu âm tim", { ...o, case_ref: "B", patient_code: "BN_B", exec_at: "2026-03-01T09:30" })])).toEqual([]);
    expect(rules([L("Định lượng Glucose", { ...o, case_ref: "A", patient_code: "BN_A" }), L("Định lượng Ure", { ...o, case_ref: "B", patient_code: "BN_B" })])).toEqual([]);
  });
  it("giờ CHỈ ĐỊNH trùng nhưng không có giờ THỰC HIỆN → không kết luận (không thay giờ chỉ định cho giờ thực hiện)", () => {
    const o = { performing_staff: "BS A", order_at: "2026-03-01T08:30" };
    expect(rules([L("Siêu âm ổ bụng", { ...o, case_ref: "A", patient_code: "BN_A" }), L("Siêu âm tim", { ...o, case_ref: "B", patient_code: "BN_B" })])).toEqual([]);
  });
  it("công khám vượt 65 lượt/ngày của một bàn khám", () => {
    const many = (k: number) => Array.from({ length: k }, (_, i) => L("Khám bệnh", { case_ref: `K${i}`, performing_staff: "BS A" }));
    expect(rules(many(65))).toEqual([]);
    expect(rules(many(67))).toEqual(["ADMIN_EXAM_OVER_65_PER_DESK", "ADMIN_EXAM_OVER_65_PER_DESK"]);
  });
});

describe("CV 1715/BHXH-CSYT mục 4: xét nghiệm SARS-CoV-2 mã Virus chung", () => {
  it("báo khi mã Virus chung mà tên nêu SARS-CoV-2; không báo mã khác hoặc virus khác", () => {
    expect(rules([L("Virus Ag miễn dịch tự động (SARS-CoV-2)", { item_code: "24.0110.1717" })])).toEqual(["ADMIN_SARS_COV2_UNNAMED"]);
    expect(rules([L("Virus test nhanh COVID-19", { item_code: "'24.0108.1720" })])).toEqual(["ADMIN_SARS_COV2_UNNAMED"]);
    expect(rules([L("Virus test nhanh cúm A", { item_code: "24.0108.1720" })])).toEqual([]);
    expect(rules([L("SARS-CoV-2 Ag test nhanh", { item_code: "24.0999.1720" })])).toEqual([]);
  });
});

describe("trùng cảnh báo vượt 65 lượt khám", () => {
  it("giữ bản ADMIN, bỏ bản EXAM_OVER_CAPACITY cùng dòng; chưa đủ căn cứ xác định tiền giảm trừ", () => {
    const base = { case_ref: "C1", item_code: "K1", order_date: "2026-03-01" };
    const out = dropDuplicateExamCapacity([{ ...base, rule_code: "EXAM_OVER_CAPACITY" }, { ...base, rule_code: "ADMIN_EXAM_OVER_65_PER_DESK" }, { ...base, case_ref: "C2", rule_code: "EXAM_OVER_CAPACITY" }]);
    expect(out.map((x) => `${x.case_ref}:${x.rule_code}`)).toEqual(["C1:ADMIN_EXAM_OVER_65_PER_DESK", "C2:EXAM_OVER_CAPACITY"]);
    const many = Array.from({ length: 66 }, (_, i) => L("Khám bệnh", { case_ref: `P${i}`, performing_staff: "BS1", item_code: `K${i}`, amount: 100 }));
    const f = runAdminChecks(many as never).filter((x) => x.rule_code === "ADMIN_EXAM_OVER_65_PER_DESK");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
  });
});


describe("TT 26/2025 số ngày dùng thuốc ngoại trú", () => {
  const D = (o: object) => ({ case_ref: "K1", department: null, icd: "J00", item_code: "T1", item_name: "Paracetamol 500mg", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", visit_type: "01", drug_days: 45, ...o });
  const codes = (l: object[]) => runAdminChecks(l as never).map((f) => f.rule_code);
  it("trên 30 ngày thì cảnh báo; bệnh Phụ lục VII được tới 90 ngày", () => {
    expect(codes([D({})])).toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
    expect(codes([D({ icd: "I10" })])).not.toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
    expect(codes([D({ icd: "I10", drug_days: 100 })])).toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
    expect(codes([D({ icd: "E11.0" })])).toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
    expect(codes([D({ visit_type: "03" })])).not.toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
  });
  it("TT 55/2025: thuốc cổ truyền/dược liệu tới 90 ngày, thuốc thang tối đa 30 ngày", () => {
    expect(codes([D({ item_name: "Viên hoàn thuốc cổ truyền Lục vị", drug_days: 60 })])).not.toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
    expect(codes([D({ item_name: "Thuốc thang Lục vị", drug_days: 45, icd: "I10" })])).toContain("ADMIN_DRUG_DAYS_OVER_LIMIT");
    const f = runAdminChecks([D({ drug_days: 60 })] as never).find((x) => x.rule_code === "ADMIN_DRUG_DAYS_OVER_LIMIT");
    expect(f?.risk_level).toBe("LOW");
  });
  it("65 lượt/bàn: thiếu số lượng không được đếm là 1; tiền chỉ tính phần lượt vượt 65", () => {
    const many = (k: number, o: object = {}) => Array.from({ length: k }, (_, i) => L("Khám bệnh", { case_ref: `K${i}`, performing_staff: "BS A", ...o }));
    expect(rules(many(70, { quantity: null }))).toEqual([]); // không biết số lượng → không kết luận vượt
    // 64 lượt + 1 dòng số lượng 3 (đơn giá 300): lượt 65 trong ngưỡng, lượt 66–67 vượt (2/3 dòng) → chỉ cảnh báo, không quy đổi thành tiền
    const f = runAdminChecks([...many(64), L("Khám bệnh", { case_ref: "Z", performing_staff: "BS A", quantity: 3, unit_price: 100, amount: 300 })] as never).filter((x) => x.rule_code === "ADMIN_EXAM_OVER_65_PER_DESK");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
  });
});
