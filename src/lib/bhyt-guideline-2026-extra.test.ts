import { describe, expect, it } from "vitest";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { RULE_LEGAL } from "./bhyt-rule-legal";

// Bổ sung 27/12/2026: các nội dung trước đây "chưa đưa vào được" nay kiểm được bằng dữ liệu (QĐ 4031, QĐ 3848, QĐ 4035, TT 26/2025). Chỉ cảnh báo, không tính tiền.
let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: "E11.9", item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-26", ...o });
const lab = (l: object[], code: string) => runLabDrugChecks(l as never).filter((f) => f.rule_code === code);
const DRUG = { group_code: "4" };
const IN = { visit_type: "03" };
const OUT = { visit_type: "02" };

const NEW_CODES = ["DM_STATIN_WITH_FIBRATE", "DM_REFILL_BEFORE_SUPPLY_END", "DENGUE_NS1_LATE", "DENGUE_PARACETAMOL_OVER_4G", "TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR", "TRIGGER_FINGER_STEROID_CONTRA"];

describe("bổ sung phác đồ 12/2026: đăng ký danh mục", () => {
  it("6 mã mới có trong danh mục, có căn cứ ghi số trang", () => {
    const by = new Map(buildRuleCatalog().map((r) => [r.code, r]));
    for (const c of NEW_CODES) {
      expect(by.get(c), c).toBeTruthy();
      expect(RULE_LEGAL[c]?.[0].clause, c).toMatch(/trang \d+/);
    }
  });
});

describe("QĐ 4031 trang 43: statin phối hợp fibrat", () => {
  it("statin + fenofibrat cùng ngày ở ĐTĐ → cảnh báo thấp, không tiền", () => {
    const f = lab([L("Atorvastatin 20mg", DRUG), L("Fenofibrat 145mg", DRUG)], "DM_STATIN_WITH_FIBRATE");
    expect(f).toHaveLength(1); expect(f[0].risk_level).toBe("LOW"); expect(f[0].amount_at_risk).toBeNull();
  });
  it("có mã tăng triglycerid E78.2 hoặc kết quả triglycerid 3,5 → không; khác ngày → không; gemfibrozil để quy tắc tương tác bắt", () => {
    expect(lab([L("Atorvastatin 20mg", { ...DRUG, icd: "E11.9;E78.2" }), L("Fenofibrat 145mg", { ...DRUG, icd: "E11.9;E78.2" })], "DM_STATIN_WITH_FIBRATE")).toHaveLength(0);
    expect(lab([L("Rosuvastatin 10mg", DRUG), L("Fenofibrat 200mg", DRUG), L("Định lượng Triglycerid", { result_value: 3.5 })], "DM_STATIN_WITH_FIBRATE")).toHaveLength(0);
    expect(lab([L("Atorvastatin 20mg", DRUG), L("Fenofibrat 145mg", { ...DRUG, order_date: "2026-12-20" })], "DM_STATIN_WITH_FIBRATE")).toHaveLength(0);
    expect(lab([L("Atorvastatin 20mg", DRUG), L("Gemfibrozil 600mg", DRUG)], "DM_STATIN_WITH_FIBRATE")).toHaveLength(0);
    expect(lab([L("Atorvastatin 20mg", { ...DRUG, icd: "I10" }), L("Fenofibrat 145mg", { ...DRUG, icd: "I10" })], "DM_STATIN_WITH_FIBRATE")).toHaveLength(0);
  });
});

describe("QĐ 4031 Bảng 2 trang 19, TT 26/2025: cấp lại thuốc khi thuốc cũ còn", () => {
  const rx = (case_ref: string, order_date: string, drug_days: number, o: object = {}) => L("Metformin 850mg", { ...DRUG, ...OUT, case_ref, order_date, drug_days, item_code: "40.795", ...o });
  it("cấp 60 ngày, 20 ngày sau cấp lại cùng mã → cảnh báo (còn 40 ngày)", () => {
    const f = lab([rx("A", "2026-10-01", 60), rx("B", "2026-10-21", 60)], "DM_REFILL_BEFORE_SUPPLY_END");
    expect(f).toHaveLength(1); expect(f[0].case_ref).toBe("B"); expect(f[0].description).toMatch(/còn khoảng 40 ngày/); expect(f[0].amount_at_risk).toBeNull();
  });
  it("còn ≤ 7 ngày, khác mã thuốc, cùng hồ sơ hoặc lượt sau là nội trú → không", () => {
    expect(lab([rx("A", "2026-10-01", 30), rx("B", "2026-10-25", 30)], "DM_REFILL_BEFORE_SUPPLY_END")).toHaveLength(0);
    expect(lab([rx("A", "2026-10-01", 60), rx("B", "2026-10-21", 60, { item_code: "40.111", item_name: "Gliclazid 30mg" })], "DM_REFILL_BEFORE_SUPPLY_END")).toHaveLength(0);
    expect(lab([rx("A", "2026-10-01", 60), rx("A", "2026-10-21", 60)], "DM_REFILL_BEFORE_SUPPLY_END")).toHaveLength(0);
    expect(lab([rx("A", "2026-10-01", 60), rx("B", "2026-10-21", 5, { visit_type: "03" })], "DM_REFILL_BEFORE_SUPPLY_END")).toHaveLength(0);
  });
  it("người bệnh không ĐTĐ → không", () => {
    expect(lab([rx("A", "2026-10-01", 60, { icd: "I10" }), rx("B", "2026-10-21", 60, { icd: "I10" })], "DM_REFILL_BEFORE_SUPPLY_END")).toHaveLength(0);
  });
});

describe("QĐ 3848: NS1 muộn và paracetamol người lớn", () => {
  const D = { icd: "A97.0", ...IN, admit_date: "2026-12-01", birth_date: "1980-05-05" };
  it("NS1 ngày thứ 8 tính từ vào viện → cảnh báo; trong 6 ngày đầu → không", () => {
    expect(lab([L("Dengue virus NS1Ag test nhanh", { ...D, exec_date: "2026-12-08" })], "DENGUE_NS1_LATE")).toHaveLength(1);
    expect(lab([L("Dengue virus NS1Ag test nhanh", { ...D, exec_date: "2026-12-06" })], "DENGUE_NS1_LATE")).toHaveLength(0);
  });
  it("paracetamol 500mg × 10 viên/ngày ở người lớn → cảnh báo trung bình; 8 viên → không; trẻ em hoặc thuốc phối hợp → không", () => {
    const f = lab([L("Paracetamol 500mg", { ...D, ...DRUG, quantity: 10, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G");
    expect(f).toHaveLength(1); expect(f[0].risk_level).toBe("MEDIUM"); expect(f[0].amount_at_risk).toBeNull();
    expect(lab([L("Paracetamol 500mg", { ...D, ...DRUG, quantity: 8, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(0);
    expect(lab([L("Paracetamol 500mg", { ...D, ...DRUG, birth_date: "2015-01-01", quantity: 10, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(0);
    expect(lab([L("Paracetamol 325mg + Tramadol 37,5mg", { ...D, ...DRUG, quantity: 14, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(0);
  });
  it("trẻ 15 kg dùng 250mg × 6 gói/ngày (1.500 mg > 900 mg) → cảnh báo; trẻ không có cân nặng → không kết luận; người lớn 45 kg dùng 3 g/ngày (> 2.700 mg) → cảnh báo", () => {
    expect(lab([L("Paracetamol 250mg", { ...D, ...DRUG, birth_date: "2020-01-01", weight_kg: 15, quantity: 6, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(1);
    expect(lab([L("Paracetamol 250mg", { ...D, ...DRUG, birth_date: "2020-01-01", weight_kg: 15, quantity: 3, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(0);
    expect(lab([L("Paracetamol 250mg", { ...D, ...DRUG, birth_date: "2020-01-01", quantity: 6, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(0);
    expect(lab([L("Paracetamol 500mg", { ...D, ...DRUG, weight_kg: 45, quantity: 6, drug_days: 1 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(1);
  });
  it("truyền paracetamol 1g/100ml × 5 chai cùng ngày → cảnh báo", () => {
    expect(lab([L("Paracetamol 1g/100ml", { ...D, ...DRUG, quantity: 5 })], "DENGUE_PARACETAMOL_OVER_4G")).toHaveLength(1);
  });
});

describe("QĐ 4035 trang 23: ngón tay lò xo", () => {
  const inj = (case_ref: string, exec_date: string, o: object = {}) => L("Tiêm bao gân gấp ngón tay", { case_ref, exec_date, order_date: exec_date, icd: "M65.3", ...o });
  it("đợt tiêm thứ 4 trong 365 ngày → cảnh báo; 3 đợt → không", () => {
    const four = [inj("A", "2026-01-05"), inj("B", "2026-04-10"), inj("C", "2026-07-15"), inj("D", "2026-10-20")];
    const f = lab(four, "TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR");
    expect(f).toHaveLength(1); expect(f[0].case_ref).toBe("D"); expect(f[0].amount_at_risk).toBeNull();
    expect(lab(four.slice(0, 3), "TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR")).toHaveLength(0);
  });
  it("tiêm nhiều ngón trong cùng tuần tính một đợt", () => {
    expect(lab([inj("A", "2026-01-05"), inj("A2", "2026-01-09"), inj("B", "2026-04-10"), inj("C", "2026-07-15")], "TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR")).toHaveLength(0);
  });
  it("mã nhiễm khuẩn tại chỗ → trung bình; đang dùng rivaroxaban (đơn còn hạn) → thấp; không có gì → không", () => {
    const a = lab([inj("A", "2026-03-01", { icd: "M65.3;L03.0" })], "TRIGGER_FINGER_STEROID_CONTRA");
    expect(a).toHaveLength(1); expect(a[0].risk_level).toBe("MEDIUM");
    const b = lab([L("Rivaroxaban 20mg", { ...DRUG, ...OUT, case_ref: "R", icd: "I48", order_date: "2026-02-15", drug_days: 30 }), inj("A", "2026-03-01")], "TRIGGER_FINGER_STEROID_CONTRA");
    expect(b).toHaveLength(1); expect(b[0].risk_level).toBe("LOW");
    expect(lab([L("Rivaroxaban 20mg", { ...DRUG, ...OUT, case_ref: "R", icd: "I48", order_date: "2026-01-01", drug_days: 30 }), inj("A", "2026-03-01")], "TRIGGER_FINGER_STEROID_CONTRA")).toHaveLength(0);
    expect(lab([inj("A", "2026-03-01")], "TRIGGER_FINGER_STEROID_CONTRA")).toHaveLength(0);
  });
});

describe("QĐ 4031 Bảng 11.1: insulin trộn sẵn 3 lần/ngày", () => {
  const cap = (d: string, q: number) => L("Định lượng glucose máu mao mạch tại giường", { ...IN, exec_date: d, quantity: q });
  const mix = L("Mixtard 30 100UI/ml", { ...DRUG, ...IN });
  it("chỉ insulin trộn sẵn: 4 lần/ngày 3 ngày trong tuần → cảnh báo ngày thứ 3; 2 ngày → không", () => {
    const f = lab([mix, cap("2026-12-01", 4), cap("2026-12-02", 3), cap("2026-12-03", 4), cap("2026-12-04", 4)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY");
    expect(f).toHaveLength(1); expect(f[0].description).toMatch(/trộn sẵn/);
    expect(lab([mix, cap("2026-12-01", 4), cap("2026-12-03", 4)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toHaveLength(0);
  });
  it("có insulin nền/nhanh → vẫn mốc 4 lần/ngày", () => {
    expect(lab([mix, L("Lantus 100UI/ml", { ...DRUG, ...IN }), cap("2026-12-01", 4), cap("2026-12-02", 4), cap("2026-12-03", 4)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toHaveLength(0);
  });
});

describe("QĐ 4035: khoảng cách 90 ngày không bắt các ngày tiêm của cùng một đợt", () => {
  it("tiêm hai ngón cách 4 ngày → không; cách 40 ngày → cảnh báo", () => {
    const inj = (case_ref: string, d: string) => L("Tiêm bao gân gấp ngón tay", { case_ref, order_date: d, exec_date: d, icd: "M65.3" });
    expect(lab([inj("A", "2026-01-05"), inj("B", "2026-01-09")], "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D")).toHaveLength(0);
    expect(lab([inj("A", "2026-01-05"), inj("B", "2026-02-14")], "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D")).toHaveLength(1);
  });
});

describe("QĐ 4031 Bảng 2.1 trang 19: khám RHM 1 năm/lần", () => {
  it("khám RHM hai hồ sơ cách 5 tháng ở ĐTĐ → cảnh báo; có mã sâu răng K02 hoặc cách 1 năm → không", () => {
    expect(lab([L("Khám Răng Hàm Mặt", { case_ref: "A", order_date: "2026-01-10" }), L("Khám Răng Hàm Mặt", { case_ref: "B", order_date: "2026-06-10" })], "LAB_INTERVAL_DM_DENTAL_EXAM_365D")).toHaveLength(1);
    expect(lab([L("Khám Răng Hàm Mặt", { case_ref: "A", order_date: "2026-01-10" }), L("Khám Răng Hàm Mặt", { case_ref: "B", order_date: "2026-06-10", icd: "E11.9;K02.1" })], "LAB_INTERVAL_DM_DENTAL_EXAM_365D")).toHaveLength(0);
    expect(lab([L("Khám Răng Hàm Mặt", { case_ref: "A", order_date: "2025-12-01" }), L("Khám Răng Hàm Mặt", { case_ref: "B", order_date: "2026-12-05" })], "LAB_INTERVAL_DM_DENTAL_EXAM_365D")).toHaveLength(0);
  });
});

describe("QĐ 4031 ĐTĐ thai kỳ trang 80: tiêu chí nhập viện", () => {
  const T = { icd: "O24.4", ...IN };
  it("nội trú O24.4, không insulin, glucose 5,8 → cảnh báo; glucose 7,5 hoặc có insulin hoặc chẩn đoán khác → không; không có kết quả → không kết luận", () => {
    const bed = L("Giường Sản khoa", { ...T, group_code: "15" });
    expect(lab([bed, L("Định lượng Glucose [Máu]", { ...T, result_value: 5.8 })], "DM_GESTATIONAL_ADMISSION_NO_CRITERIA")).toHaveLength(1);
    expect(lab([bed, L("Định lượng Glucose [Máu]", { ...T, result_value: 7.5 })], "DM_GESTATIONAL_ADMISSION_NO_CRITERIA")).toHaveLength(0);
    expect(lab([bed, L("Định lượng Glucose [Máu]", { ...T, result_value: 5.8 }), L("Insulin aspart 100UI/ml", { ...T, ...DRUG })], "DM_GESTATIONAL_ADMISSION_NO_CRITERIA")).toHaveLength(0);
    expect(lab([L("Giường Sản khoa", { ...T, icd: "O24.4;O80", group_code: "15" }), L("Định lượng Glucose [Máu]", { ...T, icd: "O24.4;O80", result_value: 5.8 })], "DM_GESTATIONAL_ADMISSION_NO_CRITERIA")).toHaveLength(0);
    expect(lab([bed, L("Định lượng Glucose [Máu]", T)], "DM_GESTATIONAL_ADMISSION_NO_CRITERIA")).toHaveLength(0);
  });
});

describe("QĐ 3848 trang 16–19: truyền dịch ở SXHD không dấu hiệu cảnh báo", () => {
  it("A97.0 có Ringer lactat → cảnh báo; có mã nôn R11 hoặc A97.1 → không; NaCl 0,9% 100 ml pha thuốc → không", () => {
    expect(lab([L("Ringer lactat 500ml", { icd: "A97.0", ...DRUG })], "DENGUE_IV_FLUID_NO_WARNING")).toHaveLength(1);
    expect(lab([L("Ringer lactat 500ml", { icd: "A97.0;R11", ...DRUG })], "DENGUE_IV_FLUID_NO_WARNING")).toHaveLength(0);
    expect(lab([L("Ringer lactat 500ml", { icd: "A97.1", ...DRUG })], "DENGUE_IV_FLUID_NO_WARNING")).toHaveLength(0);
    expect(lab([L("Natri clorid 0,9% 100ml", { icd: "A97.0", ...DRUG })], "DENGUE_IV_FLUID_NO_WARNING")).toHaveLength(0);
    expect(lab([L("Natri clorid 0,9% 500ml", { icd: "A97.0", ...DRUG })], "DENGUE_IV_FLUID_NO_WARNING")).toHaveLength(1);
  });
});

describe("đọc cân nặng CAN_NANG (XML1)", () => {
  it("cột CAN_NANG vào weight_kg; giá trị ngoài 0,3–300 bỏ qua", async () => {
    const { parseReviewLines } = await import("./bhyt-review-engine");
    const r = parseReviewLines([["MA_LK", "MA_DICH_VU", "TEN_DICH_VU", "SO_LUONG", "DON_GIA", "NGAY_YL", "CAN_NANG"], ["C1", "T1", "Paracetamol 250mg", "1", "10", "2026-10-10", "15.50"], ["C2", "T1", "Paracetamol 250mg", "1", "10", "2026-10-10", "0"]]);
    expect(r.lines.map((l) => l.weight_kg)).toEqual([15.5, null]);
  });
});

describe("QĐ 4031 trang 82–83: glucose mao mạch ngoại trú", () => {
  const cap = (q: number, o: object = {}) => L("Định lượng glucose máu mao mạch tại giường", { visit_type: "02", exec_date: "2026-12-01", quantity: q, ...o });
  it("ngoại trú chỉ dùng metformin, đo 2 lần trong ngày → cảnh báo; 1 lần, hoặc có gliclazid/insulin → không", () => {
    expect(lab([L("Metformin 850mg", { ...DRUG, visit_type: "02" }), cap(2)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toHaveLength(1);
    expect(lab([L("Metformin 850mg", { ...DRUG, visit_type: "02" }), cap(1)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toHaveLength(0);
    expect(lab([L("Gliclazid 30mg", { ...DRUG, visit_type: "02" }), cap(2)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toHaveLength(0);
  });
});
