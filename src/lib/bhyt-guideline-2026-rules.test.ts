import { describe, expect, it } from "vitest";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { runPtttCdhaChecks } from "./bhyt-pttt-cdha-rules";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { RULE_LEGAL } from "./bhyt-rule-legal";

// Quy tắc theo tài liệu chuyên môn BYT 12/2026: QĐ 4031 (ĐTĐ típ 2), QĐ 3848 (SXHD), QĐ 4035 (YHCT tập IV). Tất cả chỉ cảnh báo, không tính tiền.
let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: "E11.9", item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-26", ...o });
const lab = (l: object[], code: string) => runLabDrugChecks(l as never).filter((f) => f.rule_code === code);
const cdha = (l: object[], code: string) => runPtttCdhaChecks(l as never).filter((f) => f.rule_code === code);
const DRUG = { group_code: "4" };
const IN = { visit_type: "03" };

const NEW_CODES = [
  "LAB_INTERVAL_DM_BNP_365D", "LAB_INTERVAL_DM_UACR_365D", "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D",
  "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D", "CDHA_INTERVAL_DM_CHEST_XRAY_365D", "CDHA_INTERVAL_DM_ECHO_DOPPLER_365D", "CDHA_INTERVAL_DM_FUNDUS_365D",
  "DM_FRUCTOSAMINE_WITH_HBA1C", "DM_INSULIN_WITH_C_PEPTIDE", "DM_CAPILLARY_GLUCOSE_OVER_DAILY", "DM_ACEI_WITH_ARB",
  "DENGUE_NSAID", "DENGUE_CORTICOID_UNCOMPLICATED", "DENGUE_ADMISSION_NO_CRITERIA",
];

describe("phác đồ BYT 12/2026: đăng ký danh mục", () => {
  it("14 mã mới có trong danh mục, bật mặc định, có căn cứ ghi số trang và ghi rõ không phải điều kiện thanh toán", () => {
    const by = new Map(buildRuleCatalog().map((r) => [r.code, r]));
    for (const c of NEW_CODES) {
      expect(by.get(c), c).toBeTruthy();
      expect(by.get(c)!.default_enabled, c).toBe(true);
      const legal = RULE_LEGAL[c];
      expect(legal?.length, c).toBeGreaterThan(0);
      expect(legal![0].clause, c).toMatch(/trang \d+/);
      expect(legal![0].kind, c).toBe("GUIDANCE");
      expect(legal![0].note, c).toMatch(/không phải điều kiện thanh toán/);
    }
  });
});

describe("QĐ 4031 Bảng 2.1: khoảng cách xét nghiệm, thăm dò ở người bệnh ĐTĐ típ 2", () => {
  it("BNP/NT-proBNP dưới 1 năm ở ĐTĐ không suy tim → cảnh báo, không tiền; ≥ 365 ngày hoặc có suy tim → không", () => {
    const a = L("Định lượng NT-proBNP", { case_ref: "A", order_date: "2026-01-10" });
    const f = lab([a, L("Định lượng NT-proBNP", { case_ref: "B", order_date: "2026-07-10" })], "LAB_INTERVAL_DM_BNP_365D");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].risk_level).toBe("LOW");
    expect(lab([a, L("Định lượng NT-proBNP", { case_ref: "B", order_date: "2027-01-12" })], "LAB_INTERVAL_DM_BNP_365D")).toEqual([]);
    expect(lab([{ ...a, icd: "E11.9;I50.0" }, L("Định lượng NT-proBNP", { case_ref: "B", order_date: "2026-07-10", icd: "E11.9;I50.0" })], "LAB_INTERVAL_DM_BNP_365D")).toEqual([]);
    // Không ĐTĐ: quy tắc không xét.
    expect(lab([{ ...a, icd: "I10" }, L("Định lượng NT-proBNP", { case_ref: "B", order_date: "2026-07-10", icd: "I10" })], "LAB_INTERVAL_DM_BNP_365D")).toEqual([]);
  });
  it("albumin niệu (uACR) dưới 1 năm ở ĐTĐ không bệnh thận → cảnh báo; có bệnh thận mạn → không", () => {
    const a = L("Định lượng Albumin niệu (Microalbumin)", { case_ref: "A", order_date: "2026-02-01" });
    expect(lab([a, L("Định lượng Albumin niệu (Microalbumin)", { case_ref: "B", order_date: "2026-08-01" })], "LAB_INTERVAL_DM_UACR_365D")).toHaveLength(1);
    expect(lab([{ ...a, icd: "E11.2;N18.3" }, L("Định lượng Albumin niệu (Microalbumin)", { case_ref: "B", order_date: "2026-08-01", icd: "E11.2;N18.3" })], "LAB_INTERVAL_DM_UACR_365D")).toEqual([]);
    expect(lab([a, L("Định lượng Albumin niệu (Microalbumin)", { case_ref: "B", order_date: "2027-02-02" })], "LAB_INTERVAL_DM_UACR_365D")).toEqual([]);
  });
  it("siêu âm ổ bụng ĐTĐ: 90–179 ngày → cảnh báo phác đồ; dưới 90 ngày chỉ quy tắc 90 ngày cũ bắt (không trùng); có bệnh bụng → không", () => {
    const a = L("Siêu âm ổ bụng", { case_ref: "A", order_date: "2026-01-01" });
    const at = (d: string, o: object = {}) => [a, L("Siêu âm ổ bụng", { case_ref: "B", order_date: d, ...o })];
    expect(cdha(at("2026-05-01"), "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D")).toHaveLength(1);
    expect(cdha(at("2026-05-01"), "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D")[0].risk_level).toBe("LOW");
    expect(cdha(at("2026-02-15"), "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D")).toEqual([]);
    expect(cdha(at("2026-02-15"), "CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D")).toHaveLength(1);
    expect(cdha(at("2026-07-05"), "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D")).toEqual([]);
    expect(cdha([{ ...a, icd: "E11.9;K80.2" }, L("Siêu âm ổ bụng", { case_ref: "B", order_date: "2026-05-01", icd: "E11.9;K80.2" })], "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D")).toEqual([]);
  });
  it("X-quang ngực ĐTĐ dưới 1 năm → cảnh báo; có viêm phổi → không", () => {
    const a = L("Chụp X-quang ngực thẳng", { case_ref: "A", order_date: "2026-01-01" });
    expect(cdha([a, L("Chụp X-quang ngực thẳng", { case_ref: "B", order_date: "2026-09-01" })], "CDHA_INTERVAL_DM_CHEST_XRAY_365D")).toHaveLength(1);
    expect(cdha([a, L("Chụp X-quang ngực thẳng", { case_ref: "B", order_date: "2026-09-01", icd: "E11.9;J18.9" })], "CDHA_INTERVAL_DM_CHEST_XRAY_365D")).toEqual([]);
  });
  it("siêu âm tim/Doppler ĐTĐ dưới 1 năm → cảnh báo; có bệnh tim → không; THA đơn thuần vẫn xét", () => {
    const a = L("Siêu âm Doppler tim", { case_ref: "A", order_date: "2026-01-01", icd: "E11.9;I10" });
    expect(cdha([a, L("Siêu âm Doppler tim", { case_ref: "B", order_date: "2026-06-01", icd: "E11.9;I10" })], "CDHA_INTERVAL_DM_ECHO_DOPPLER_365D")).toHaveLength(1);
    expect(cdha([a, L("Siêu âm Doppler tim", { case_ref: "B", order_date: "2026-06-01", icd: "E11.9;I25.1" })], "CDHA_INTERVAL_DM_ECHO_DOPPLER_365D")).toEqual([]);
  });
  it("chụp đáy mắt ĐTĐ không bệnh mắt dưới 1 năm → cảnh báo; có bệnh võng mạc ĐTĐ (E11.3/H36) → không", () => {
    const a = L("Chụp đáy mắt không huỳnh quang", { case_ref: "A", order_date: "2026-01-01" });
    expect(cdha([a, L("Chụp đáy mắt không huỳnh quang", { case_ref: "B", order_date: "2026-08-01" })], "CDHA_INTERVAL_DM_FUNDUS_365D")).toHaveLength(1);
    expect(cdha([a, L("Chụp đáy mắt không huỳnh quang", { case_ref: "B", order_date: "2026-08-01", icd: "E11.3;H36.0" })], "CDHA_INTERVAL_DM_FUNDUS_365D")).toEqual([]);
  });
});

describe("QĐ 4031: xét nghiệm cùng lần, glucose mao mạch, thuốc hạ áp", () => {
  it("Fructosamin cùng ngày HbA1c ở ĐTĐ → cảnh báo dòng Fructosamin; khác ngày, có thai hoặc không ĐTĐ → không", () => {
    const f = lab([L("Định lượng HbA1c"), L("Định lượng Fructosamin")], "DM_FRUCTOSAMINE_WITH_HBA1C");
    expect(f).toHaveLength(1); expect(f[0].item_name).toBe("Định lượng Fructosamin"); expect(f[0].amount_at_risk).toBeNull();
    expect(lab([L("Định lượng HbA1c"), L("Định lượng Fructosamin", { order_date: "2026-12-27" })], "DM_FRUCTOSAMINE_WITH_HBA1C")).toEqual([]);
    expect(lab([L("Định lượng HbA1c", { icd: "O24.4" }), L("Định lượng Fructosamin", { icd: "E11.9;O24.4" })], "DM_FRUCTOSAMINE_WITH_HBA1C")).toEqual([]);
    expect(lab([L("Định lượng HbA1c", { icd: "R73.0" }), L("Định lượng Fructosamin", { icd: "R73.0" })], "DM_FRUCTOSAMINE_WITH_HBA1C")).toEqual([]);
  });
  it("insulin và C-peptide cùng ngày ở ĐTĐ → cảnh báo; có hạ glucose máu E16 → không; thuốc insulin không bị nhầm là xét nghiệm", () => {
    expect(lab([L("Định lượng Insulin [Máu]"), L("Định lượng C-Peptid")], "DM_INSULIN_WITH_C_PEPTIDE")).toHaveLength(1);
    expect(lab([L("Định lượng Insulin [Máu]", { icd: "E11.9;E16.2" }), L("Định lượng C-Peptid")], "DM_INSULIN_WITH_C_PEPTIDE")).toEqual([]);
    expect(lab([L("Insulin Mixtard 30 100IU/ml", DRUG), L("Định lượng C-Peptid")], "DM_INSULIN_WITH_C_PEPTIDE")).toEqual([]);
  });
  it("glucose mao mạch nội trú: không insulin > 2 lần/ngày → cảnh báo; có insulin ≤ 4 → không, > 4 → cảnh báo", () => {
    const g = (q: number, o: object = {}) => L("Xét nghiệm đường máu mao mạch tại giường", { quantity: q, ...IN, ...o });
    const oral = [L("Metformin 850mg", { ...DRUG, ...IN }), g(3)];
    const f = lab(oral, "DM_CAPILLARY_GLUCOSE_OVER_DAILY");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].description).toMatch(/2 lần\/ngày/);
    expect(lab([L("Metformin 850mg", { ...DRUG, ...IN }), g(2)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toEqual([]);
    expect(lab([L("Lantus Solostar 100IU/ml", { ...DRUG, ...IN }), g(4)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toEqual([]);
    expect(lab([L("Lantus Solostar 100IU/ml", { ...DRUG, ...IN }), g(5)], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toHaveLength(1);
  });
  it("glucose mao mạch: không xét ngoại trú có insulin (ngoại trú không insulin/sulfonylurea xem bộ bổ sung), hồi sức, ca dùng corticoid, nhiễm khuẩn huyết", () => {
    const g = (o: object = {}) => L("Xét nghiệm đường máu mao mạch tại giường", { quantity: 6, ...IN, ...o });
    expect(lab([g({ visit_type: "02" }), L("Insulin glargine (Lantus) 100IU/ml", { ...DRUG, visit_type: "02" })], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toEqual([]);
    expect(lab([g({ department: "Khoa Hồi sức tích cực" })], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toEqual([]);
    expect(lab([g(), L("Methylprednisolon 40mg", { ...DRUG, ...IN })], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toEqual([]);
    expect(lab([g({ icd: "E11.9;A41.9" })], "DM_CAPILLARY_GLUCOSE_OVER_DAILY")).toEqual([]);
  });
  it("ức chế men chuyển + ức chế thụ thể cùng ngày ở ĐTĐ → cảnh báo; khác ngày (đổi thuốc) hoặc không ĐTĐ → không", () => {
    const f = lab([L("Perindopril 5mg", DRUG), L("Losartan 50mg", DRUG)], "DM_ACEI_WITH_ARB");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
    expect(lab([L("Perindopril 5mg", DRUG), L("Losartan 50mg", { ...DRUG, order_date: "2026-12-28" })], "DM_ACEI_WITH_ARB")).toEqual([]);
    expect(lab([L("Perindopril 5mg", { ...DRUG, icd: "I10" }), L("Losartan 50mg", { ...DRUG, icd: "I10" })], "DM_ACEI_WITH_ARB")).toEqual([]);
  });
});

describe("QĐ 3848 sốt xuất huyết Dengue", () => {
  const D = { icd: "A97.0" };
  it("NSAID ở ca SXHD → cảnh báo; paracetamol không; aspirin ở người bệnh mạch vành hạ mức LOW", () => {
    const f = lab([L("Ibuprofen 400mg", { ...DRUG, ...D }), L("Paracetamol 500mg", { ...DRUG, ...D })], "DENGUE_NSAID");
    expect(f.map((x) => x.item_name)).toEqual(["Ibuprofen 400mg"]); expect(f[0].risk_level).toBe("MEDIUM"); expect(f[0].amount_at_risk).toBeNull();
    expect(lab([L("Aspirin 81mg", { ...DRUG, icd: "A97.0;I25.1" })], "DENGUE_NSAID")[0].risk_level).toBe("LOW");
    expect(lab([L("Ibuprofen 400mg", { ...DRUG, icd: "M54.5" })], "DENGUE_NSAID")).toEqual([]);
  });
  it("corticoid toàn thân ở SXHD chưa biến chứng → cảnh báo; có dấu hiệu cảnh báo, có hen hoặc dạng nhỏ mắt → không", () => {
    expect(lab([L("Dexamethason 4mg/ml", { ...DRUG, ...D })], "DENGUE_CORTICOID_UNCOMPLICATED")).toHaveLength(1);
    expect(lab([L("Dexamethason 4mg/ml", { ...DRUG, icd: "A97.1" })], "DENGUE_CORTICOID_UNCOMPLICATED")).toEqual([]);
    expect(lab([L("Methylprednisolon 40mg", { ...DRUG, icd: "A97.0;J45.9" })], "DENGUE_CORTICOID_UNCOMPLICATED")).toEqual([]);
    expect(lab([L("Dexamethason nhỏ mắt 0,1%", { ...DRUG, ...D })], "DENGUE_CORTICOID_UNCOMPLICATED")).toEqual([]);
  });
  it("nhập viện SXHD không dấu hiệu cảnh báo, 30 tuổi, không bệnh nền → cảnh báo; ≥ 60 tuổi, có thai, ĐTĐ, ngoại trú, thiếu tuổi → không", () => {
    const bed = (o: object = {}) => L("Giường Nội khoa loại 1", { group_code: "15", ...IN, ...D, birth_date: "1996-05-01", admit_date: "2026-12-20", ...o });
    const f = lab([bed()], "DENGUE_ADMISSION_NO_CRITERIA");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].description).toMatch(/tuổi 30/);
    expect(lab([bed({ birth_date: "1960-01-01" })], "DENGUE_ADMISSION_NO_CRITERIA")).toEqual([]);
    expect(lab([bed({ icd: "A97.0;O99.8" })], "DENGUE_ADMISSION_NO_CRITERIA")).toEqual([]);
    expect(lab([bed({ icd: "A97.0;E11.9" })], "DENGUE_ADMISSION_NO_CRITERIA")).toEqual([]);
    expect(lab([bed({ icd: "A97.1" })], "DENGUE_ADMISSION_NO_CRITERIA")).toEqual([]);
    expect(lab([bed({ visit_type: "02" })], "DENGUE_ADMISSION_NO_CRITERIA")).toEqual([]);
    expect(lab([bed({ birth_date: null })], "DENGUE_ADMISSION_NO_CRITERIA")).toEqual([]);
  });
});

describe("QĐ 4035 YHCT tập IV: ngón tay lò xo", () => {
  it("tiêm corticoid bao gân nhắc lại dưới 90 ngày ở M65.3 → cảnh báo; ≥ 90 ngày hoặc không phải M65.3 → không", () => {
    const a = L("Tiêm bao gân gấp ngón tay", { case_ref: "A", order_date: "2026-03-01", icd: "M65.3" });
    expect(lab([a, L("Tiêm bao gân gấp ngón tay", { case_ref: "B", order_date: "2026-04-15", icd: "M65.3" })], "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D")).toHaveLength(1);
    expect(lab([a, L("Tiêm bao gân gấp ngón tay", { case_ref: "B", order_date: "2026-06-05", icd: "M65.3" })], "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D")).toEqual([]);
    expect(lab([{ ...a, icd: "M75.1" }, L("Tiêm bao gân gấp ngón tay", { case_ref: "B", order_date: "2026-04-15", icd: "M75.1" })], "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D")).toEqual([]);
  });
});
