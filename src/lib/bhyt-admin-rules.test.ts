import { describe, expect, it } from "vitest";
import { runAdminChecks } from "./bhyt-admin-rules";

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
});
