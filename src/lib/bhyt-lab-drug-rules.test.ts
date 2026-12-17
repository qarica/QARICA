import { describe, expect, it } from "vitest";
import { runLabDrugChecks, basicSalaryOn, LAB_DRUG_RULE_CODES, LAB_DRUG_RULE_GUIDE } from "./bhyt-lab-drug-rules";
import { runDvktChecks, DVKT_RULE_CODES } from "./bhyt-dvkt-rules";

let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const rules = (l: object[]) => runLabDrugChecks(l as never).map((f) => f.rule_code);

describe("PL6 xét nghiệm", () => {
  it("8 quy tắc xét nghiệm ưu tiên không tính tiền", () => {
    const scenarios: [string, object[]][] = [
      ["LAB_CROSSMATCH_OVER_UNITS", [L("Phản ứng hòa hợp môi trường nước muối", { quantity: 2 }), L("Khối hồng cầu", { quantity: 1 })]],
      ["LAB_CRP_WITH_PROCALCITONIN", [L("Định lượng CRP/CRPhs"), L("Định lượng Pro-calcitonin [Máu]")]],
      ["LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", [L("Định lượng Procalcitonin", { quantity: 2, amount: 200 })]],
      ["LAB_AFB_OVER_2_PER_DAY", [L("Vi khuẩn kháng thuốc nhuộm soi tìm AFB", { quantity: 3, amount: 300 })]],
      ["LAB_LDL_WITH_LIPID_PANEL", [L("Định lượng Cholesterol toàn phần"), L("Định lượng Triglycerid"), L("Định lượng HDL-C"), L("Định lượng LDL-C")]],
      ["LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN", [L("Định lượng Protein toàn phần"), L("Định lượng Albumin"), L("Định lượng Globulin")]],
      ["LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT", [L("Định lượng Bilirubin toàn phần"), L("Định lượng Bilirubin trực tiếp"), L("Định lượng Bilirubin gián tiếp")]],
      ["LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN", [L("Định lượng Albumin"), L("Định lượng Protein toàn phần"), L("Tỷ lệ A/G")]],
    ];
    for (const [code, lines] of scenarios) {
      const findings = runLabDrugChecks(lines as never).filter(f => f.rule_code === code);
      expect(findings.length, code).toBeGreaterThan(0);
      for (const finding of findings) expect(finding.amount_at_risk, code).toBeNull();
    }
  });

  it("TPTTBM + huyết đồ cùng ngày → cảnh báo huyết đồ; khác ngày thì không", () => {
    const f = runLabDrugChecks([L("Tổng phân tích tế bào máu ngoại vi"), L("Huyết đồ")] as never);
    expect(f.map((x) => x.rule_code)).toEqual(["LAB_PAIR_CBC_WITH_HEMATOGRAM"]);
    expect(f[0].item_name).toBe("Huyết đồ");
    expect(f[0].amount_at_risk).toBeNull();
    expect(rules([L("Tổng phân tích tế bào máu ngoại vi"), L("Huyết đồ", { order_date: "2026-03-05" })])).toEqual([]);
  });
  it("khoảng cách mỡ máu 60 ngày giữa hai ca của cùng người bệnh", () => {
    const f = rules([L("Định lượng Cholesterol toàn phần", { case_ref: "A", order_date: "2026-01-01", icd: "E78.0" }), L("Định lượng Cholesterol toàn phần", { case_ref: "B", order_date: "2026-02-10", icd: "E78.0" })]);
    expect(f).toContain("LAB_INTERVAL_LIPID_PANEL_60D");
    expect(rules([L("Định lượng Cholesterol toàn phần", { case_ref: "A", order_date: "2026-01-01", icd: "E78" }), L("Định lượng Cholesterol toàn phần", { case_ref: "B", order_date: "2026-04-10", icd: "E78" })])).not.toContain("LAB_INTERVAL_LIPID_PANEL_60D");
  });
  it("mỡ máu không có E78 và không dùng thuốc hạ mỡ máu", () => {
    expect(rules([L("Định lượng Triglycerid", { icd: "J20" })])).toContain("LAB_NEED_LIPID_PANEL_NO_DISORDER");
    expect(rules([L("Định lượng Triglycerid", { icd: "E78.5" })])).not.toContain("LAB_NEED_LIPID_PANEL_NO_DISORDER");
    expect(rules([L("Định lượng Triglycerid", { icd: "J20" }), L("Atorvastatin 20mg")])).not.toContain("LAB_NEED_LIPID_PANEL_NO_DISORDER");
  });
  it("nuôi cấy vi khuẩn không có kháng sinh; AFB quá 2 lần/ngày; LDL cùng 3 xét nghiệm mỡ máu", () => {
    expect(rules([L("Vi khuẩn nuôi cấy và định danh hệ thống tự động")])).toContain("LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC");
    expect(rules([L("Vi khuẩn nuôi cấy và định danh hệ thống tự động"), L("Ceftriaxon 1g")])).not.toContain("LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC");
    expect(rules([L("Vi khuẩn kháng thuốc nhuộm soi tìm AFB", { quantity: 3 })])).toContain("LAB_AFB_OVER_2_PER_DAY");
    expect(rules([L("Định lượng Cholesterol toàn phần", { icd: "E78" }), L("Định lượng Triglycerid", { icd: "E78" }), L("Định lượng HDL-C", { icd: "E78" }), L("Định lượng LDL-C", { icd: "E78" })])).toContain("LAB_LDL_WITH_LIPID_PANEL");
  });
  it("Bilirubin gián tiếp và tỷ lệ A/G ngoại suy được: chỉ bắt khi có đủ xét nghiệm gốc cùng ngày", () => {
    expect(rules([L("Định lượng Bilirubin toàn phần"), L("Định lượng Bilirubin trực tiếp"), L("Định lượng Bilirubin gián tiếp")])).toContain("LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT");
    expect(rules([L("Định lượng Bilirubin toàn phần"), L("Định lượng Bilirubin gián tiếp")])).not.toContain("LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT");
    expect(rules([L("Định lượng Bilirubin toàn phần"), L("Định lượng Bilirubin trực tiếp"), L("Định lượng Bilirubin gián tiếp", { order_date: "2026-03-02" })])).not.toContain("LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT");
    expect(rules([L("Định lượng Albumin"), L("Định lượng Protein toàn phần"), L("Tỷ lệ A/G")])).toContain("LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN");
    expect(rules([L("Định lượng Albumin"), L("Tỷ lệ A/G")])).not.toContain("LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN");
    expect(rules([L("Định lượng CRP/CRPhs"), L("Định lượng Pro-calcitonin [Máu]")])).toContain("LAB_CRP_WITH_PROCALCITONIN");
    expect(rules([L("Định lượng CRP/CRPhs")])).not.toContain("LAB_CRP_WITH_PROCALCITONIN");
    expect(rules([L("Định lượng CRP/CRPhs"), L("Định lượng Pro-calcitonin [Máu]", { order_date: "2026-03-02" })])).not.toContain("LAB_CRP_WITH_PROCALCITONIN");
  });
  it("Pro-GRP không có ung thư phổi; troponin không có bệnh tim", () => {
    expect(rules([L("Định lượng Pro-GRP", { icd: "J18" })])).toContain("LAB_NEED_PRO_GRP_NO_SCLC");
    expect(rules([L("Định lượng Pro-GRP", { icd: "C34.1" })])).not.toContain("LAB_NEED_PRO_GRP_NO_SCLC");
    expect(rules([L("Định lượng Troponin T hs", { icd: "K29" })])).toContain("LAB_NEED_TROPONIN_NO_CARDIAC");
  });
  it("HbA1c khoảng cách 90 ngày và HCV tải lượng 140 ngày", () => {
    expect(rules([L("Định lượng HbA1c", { case_ref: "A", order_date: "2026-01-01" }), L("Định lượng HbA1c", { case_ref: "B", order_date: "2026-02-01" })])).toContain("LAB_INTERVAL_HBA1C_90D");
    expect(rules([L("HCV đo tải lượng Realtime PCR", { case_ref: "A", order_date: "2026-01-01" }), L("HCV đo tải lượng Realtime PCR", { case_ref: "B", order_date: "2026-04-15" })])).toContain("LAB_INTERVAL_HCV_VIRAL_LOAD_140D");
  });
});

describe("PL7 thuốc", () => {
  it("oxy cùng thở máy; thuốc tê cùng phẫu thuật; oxytocin cùng đỡ đẻ; vitamin K1 cùng mổ lấy thai", () => {
    expect(rules([L("Thở máy xâm nhập"), L("Oxy")])).toContain("LAB_PAIR_OXYGEN_WITH_VENTILATOR");
    expect(rules([L("Phẫu thuật cắt túi mật"), L("Bupivacain 0,5%")])).toContain("LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE");
    expect(rules([L("Đỡ đẻ thường ngôi chỏm"), L("Oxytocin 5 UI")])).toContain("LAB_PAIR_OXYTOCIN_IN_DELIVERY");
    expect(rules([L("Phẫu thuật lấy thai"), L("Vitamin K1 1mg")])).toContain("LAB_PAIR_VITAMIN_K1_IN_DELIVERY");
  });
  it("palonosetron lặp lại dưới 7 ngày (cùng người bệnh, kể cả cùng đợt)", () => {
    expect(rules([L("Palonosetron 0,25mg", { order_date: "2026-03-01" }), L("Palonosetron 0,25mg", { order_date: "2026-03-05" })])).toContain("LAB_INTERVAL_PALONOSETRON_7D");
    expect(rules([L("Palonosetron 0,25mg", { order_date: "2026-03-01" }), L("Palonosetron 0,25mg", { order_date: "2026-03-10" })])).not.toContain("LAB_INTERVAL_PALONOSETRON_7D");
  });
  it("chỉ định ICD: glucosamin chỉ thoái hóa khớp gối; amoxicilin+sulbactam chỉ viêm phổi/tai giữa", () => {
    expect(rules([L("Glucosamin 1500mg", { icd: "M54.5" })])).toContain("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA");
    expect(rules([L("Glucosamin 1500mg", { icd: "M17.1" })])).not.toContain("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA");
    expect(rules([L("Amoxicillin + sulbactam 1,5g tiêm", { icd: "J18.9" })])).not.toContain("DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ");
    expect(rules([L("Amoxicillin + sulbactam 1,5g tiêm", { icd: "K29" })])).toContain("DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ");
  });
  it("ba điều kiện thuốc chỉ áp đường tiêm; không tự tính tiền hoặc suy đường dùng từ hàm lượng", () => {
    for (const [name, code, good] of [
      ["Amoxicillin + sulbactam", "AMOXICILLIN_SULBACTAM_INJ", "J18.9"],
      ["Piracetam", "PIRACETAM_INJ_NOT_MYOCLONUS", "G25.3"],
      ["Vinpocetin", "VINPOCETINE_NOT_VASCULAR_DEMENTIA", "F01.9"],
    ]) {
      const id = "DRUG_INDIC_" + code;
      const f = runLabDrugChecks([L(name + " tiêm", { icd: "K29" })] as never).find(x => x.rule_code === id);
      expect(f, id).toBeDefined();
      expect(f?.amount_at_risk, id).toBeNull();
      for (const suffix of [" viên uống", " 500mg"]) expect(rules([L(name + suffix, { icd: "K29" })])).not.toContain(id);
      expect(rules([L(name + " tiêm", { icd: good })])).not.toContain(id);
    }
  });
  it("ICD tuần hoàn hoặc phình động mạch không tự chứng minh chỉ định thuốc", () => {
    for (const [name, icd, id] of [
      ["Acid thioctic", "E11.5", "THIOCTIC_NOT_DIABETIC_NEUROPATHY"],
      ["Nimodipin", "I67.1", "NIMODIPINE_NOT_SAH"],
      ["Vinpocetin tiêm", "I69", "VINPOCETINE_NOT_VASCULAR_DEMENTIA"],
      ["Esomeprazol 40mg", "K29.7", "ESOMEPRAZOLE_PAYMENT_CONDITION"],
    ]) {
      const f = runLabDrugChecks([L(name, { icd })] as never).find(x => x.rule_code === "DRUG_INDIC_" + id);
      expect(f, id).toBeDefined();
      expect(f?.amount_at_risk, id).toBeNull();
    }
  });
  it("PL7 #9/#2: ampicilin+sulbactam và cefotaxim cần ICD nhiễm khuẩn (khác hoạt chất amoxicilin+sulbactam); ca có phẫu thuật bị bỏ qua", () => {
    expect(rules([L("Ampicilin + sulbactam 1,5g", { icd: "K29" })])).toContain("DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION");
    expect(rules([L("Ampicilin + sulbactam 1,5g", { icd: "K29" })])).not.toContain("DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ");
    expect(rules([L("Ampicilin + sulbactam 1,5g", { icd: "J18.9" })])).not.toContain("DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION");
    expect(rules([L("Amoxicillin + sulbactam 1,5g", { icd: "J18.9" }), L("Ampicilin + sulbactam", { icd: "J18.9" })])).not.toContain("DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION");
    expect(rules([L("Goldcefo 1g", { icd: "K29" })])).toContain("DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION");
    expect(rules([L("Goldcefo 1g", { icd: "A41.9" })])).not.toContain("DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION");
    expect(rules([L("Goldcefo 1g", { icd: "K29" }), L("Phẫu thuật cắt túi mật", { icd: "K29" })])).not.toContain("DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION");
    expect(rules([L("Goldcefo 1g", { icd: null })])).toEqual([]);
  });
  it("PL7 #52/#56/#59: Gelactive Fort, Phalintop, Tioga — chống chỉ định theo HDSD", () => {
    expect(rules([L("Phalintop", { icd: "E11.9" })])).toContain("DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED");
    expect(rules([L("Phalintop", { icd: "K29" })])).not.toContain("DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED");
    expect(rules([L("Tioga 400", { icd: "K83.0" })])).toContain("DRUG_CONTRA_TIOGA_CONTRAINDICATED");
    expect(rules([L("Tioga 400", { icd: "K76.0" })])).not.toContain("DRUG_CONTRA_TIOGA_CONTRAINDICATED");
    expect(rules([L("Gelactive Fort", { icd: "O14.1" })])).toContain("DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED");
    expect(rules([L("Gelactive Fort", { icd: "K29" })])).not.toContain("DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED");
  });
  it("PL7 #27: Esomeprazol — hồi sức / người lớn loét–trào ngược / trẻ ≤12 chỉ trào ngược", () => {
    const C = "DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION";
    expect(rules([L("Esomeprazol 40mg", { icd: "K29.7" })])).toContain(C);
    expect(rules([L("Esomeprazol 40mg", { icd: "K29.7" }), L("Giường hồi sức tích cực", { icd: "K29.7" })])).not.toContain(C);
    expect(rules([L("Esomeprazol 40mg", { icd: "K25.3", age_years: 40 })])).not.toContain(C);
    expect(rules([L("Esomeprazol 40mg", { icd: "K25.3", age_years: 8 })])).toContain(C);
    expect(rules([L("Esomeprazol 40mg", { icd: "K21.9", age_years: 8 })])).not.toContain(C);
    expect(rules([L("Esomeprazol 40mg", { icd: "K25.3", age_years: null })])).not.toContain(C);
    expect(rules([L("Esomeprazol 40mg", { icd: null })])).not.toContain(C);
  });
  it("nguồn 4 (PL I TT 20/2022): thuốc có điều kiện ICD — báo khi ICD ngoài nhóm, không báo khi đúng", () => {
    const cases: [string, string, string, string][] = [
      ["Fentanyl miếng dán 25mcg", "K29", "C34.9", "FENTANYL_PATCH_NOT_CANCER"],
      ["Oxycodon 10mg uống", "K29", "C50.9", "OXYCODONE_NOT_CANCER"],
      ["Alendronat 70mg", "K29", "M81.0", "ALENDRONATE_NOT_OSTEOPOROSIS"],
      ["Peginterferon alfa-2a", "K29", "B18.2", "PEGINTERFERON_NOT_HCV"],
      ["Pemetrexed 500mg", "K29", "C34.1", "PEMETREXED_NOT_NSCLC_MESOTHELIOMA"],
      ["Abirateron 250mg", "K29", "C61", "ABIRATERONE_NOT_PROSTATE_CA"],
      ["Mirena levonorgestrel đặt tử cung", "K29", "N92.1", "LEVONORGESTREL_IUS_NOT_MENORRHAGIA"],
    ];
    expect(rules([L("Fentanyl 0,1mg/2ml tiêm", { icd: "K29" })])).not.toContain("DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER");
    expect(rules([L("Ceftazidim + avibactam", { icd: "K29" })])).toEqual([]);
    for (const [name, bad, good, id] of cases) {
      expect(rules([L(name, { icd: bad })])).toContain(`DRUG_INDIC_${id}`);
      expect(rules([L(name, { icd: good })])).not.toContain(`DRUG_INDIC_${id}`);
    }
  });
  it("Oxycodon: chỉ áp dạng uống; dạng tiêm/không rõ đường dùng không kết luận", () => {
    const C = "DRUG_INDIC_OXYCODONE_NOT_CANCER";
    expect(rules([L("Oxycodon 10mg viên uống", { icd: "K29" })])).toContain(C);
    expect(rules([L("Oxycodon 10mg viên uống", { icd: "C50.9" })])).not.toContain(C);
    expect(rules([L("Oxycodon 10mg/ml tiêm", { icd: "K29" })])).not.toContain(C);
    expect(rules([L("Oxycodon 10mg", { icd: "K29" })])).not.toContain(C); // không rõ đường dùng → noData
    expect(rules([L("Oxycodon 10mg viên uống", { icd: null })])).not.toContain(C);
  });
  it("nguồn 3: men gan ĐTĐ-THA < 90 ngày; cetirizin <6 tuổi, loratadin <2 tuổi", () => {
    const two = (n: string, d2: string, icd = "E11.9") => rules([L(n, { icd, order_date: "2026-01-01", case_ref: "A", patient_code: "P1" }), L(n, { icd, order_date: d2, case_ref: "B", patient_code: "P1" })]);
    expect(two("Định lượng AST (GOT)", "2026-02-01")).toContain("LAB_INTERVAL_LIVER_ENZYME_90D_CHRONIC");
    expect(rules([L("Cetirizin 10mg", { age_years: 4 })])).toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Cetirizin 10mg", { age_years: 20 })])).not.toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Loratadin 10mg", { age_years: 1 })])).toContain("DRUG_SAFETY_AGE");
  });
  it("nguồn 3: SCC, sinh thiết cắt lạnh, điện não đồ", () => {
    expect(rules([L("Định lượng SCC", { icd: "K29" })])).toContain("LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER");
    expect(rules([L("Định lượng SCC", { icd: "C53.9" })])).not.toContain("LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER");
    expect(rules([L("Xét nghiệm sinh thiết tức thì bằng cắt lạnh", { icd: "K29" })])).toContain("LAB_NEED_FROZEN_SECTION_NO_SURGERY");
    expect(rules([L("Xét nghiệm sinh thiết tức thì bằng cắt lạnh", { icd: "K29" }), L("Phẫu thuật cắt túi mật", { icd: "K29" })])).not.toContain("LAB_NEED_FROZEN_SECTION_NO_SURGERY");
    expect(rules([L("Ghi điện não đồ thông thường", { icd: "K29" })])).toContain("LAB_NEED_EEG_NO_NEURO_DX");
    expect(rules([L("Ghi điện não đồ thông thường", { icd: "G40.9" })])).not.toContain("LAB_NEED_EEG_NO_NEURO_DX");
  });
  it("VBHN 17 DM2 mục 11 (Body Plethysmography): biến dạng cột sống/phổi do xạ trị/phẫu thuật ngực không bị cảnh báo sai; không có chỉ định thì vẫn cảnh báo", () => {
    const BP = "Đo biến đổi thể tích toàn thân - Body Plethysmography";
    expect(rules([L(BP, { icd: "K29" })])).toContain("LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX");
    expect(rules([L(BP, { icd: "M41.1" })])).not.toContain("LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX");
    expect(rules([L(BP, { icd: "J70.1" })])).not.toContain("LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX");
    expect(rules([L(BP, { icd: "J44.9" })])).not.toContain("LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX");
    expect(rules([L(BP, { icd: "K29" }), L("Phẫu thuật cắt thùy phổi", { icd: "K29" })])).not.toContain("LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX");
  });
  it("nguồn 3 STT 38: kháng sinh ngoại trú ≥2 đợt cùng quý — chỉ cảnh báo, không số tiền", () => {
    const ab = (cs: string, d: string, p = "P1", n = "Amoxicillin 500mg", vt = "01") => L(n, { case_ref: cs, patient_code: p, order_date: d, visit_type: vt, amount: 50000 } as never);
    const f = (ls: ReturnType<typeof ab>[]) => runLabDrugChecks(ls as never).filter((x) => x.rule_code === "DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE");
    expect(f([ab("A", "2026-01-05"), ab("B", "2026-03-20")])).toHaveLength(1);
    expect(f([ab("A", "2026-01-05"), ab("B", "2026-03-20")])[0].amount_at_risk).toBeNull();
    expect(f([ab("A", "2026-01-05"), ab("B", "2026-04-02")])).toHaveLength(0);
    expect(f([ab("A", "2026-01-05"), ab("B", "2026-02-02", "P2")])).toHaveLength(0);
    expect(f([ab("A", "2026-01-05"), ab("A", "2026-01-06")])).toHaveLength(0);
    expect(f([ab("A", "2026-01-05", "P1", "Rifampicin 150mg"), ab("B", "2026-02-02", "P1", "Rifampicin 150mg")])).toHaveLength(0);
    expect(f([ab("A", "2026-01-05", "P1", "Amoxicillin 500mg", "03"), ab("B", "2026-02-02", "P1", "Amoxicillin 500mg", "03")])).toHaveLength(0);
  });
  it("không có ICD thì không báo thiếu chỉ định (không đủ dữ liệu)", () => {
    expect(rules([L("Glucosamin 1500mg", { icd: null })])).toEqual([]);
  });
  it("chống chỉ định ICD: Coryol/suy tim, Vitamin 3B/ung thư, metformin/suy thận", () => {
    expect(runLabDrugChecks([L("Coryol 6,25", { icd: "I50.0" })] as never)[0]?.risk_level).toBe("HIGH");
    expect(rules([L("Vitamin 3B", { icd: "C16.9" })])).toContain("DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY");
    expect(rules([L("Metformin 850", { icd: "E11.9" })])).toEqual([]);
  });
  it("alpha chymotrypsin không có chấn thương/phẫu thuật/bỏng", () => {
    expect(rules([L("Alpha chymotrypsin 4,2mg", { icd: "J20" })])).toContain("LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE");
    expect(rules([L("Alpha chymotrypsin 4,2mg", { icd: "S82.0" })])).not.toContain("LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE");
  });
});

describe("an toàn thuốc theo dữ liệu tham chiếu", () => {
  it("NSAID ở người bệnh hen (PL2) nhưng aspirin được loại trừ", () => {
    expect(rules([L("Meloxicam 7,5mg", { icd: "J45.9" })])).toContain("DRUG_SAFETY_ICD");
    expect(rules([L("Aspirin 81mg", { icd: "J45.9" })])).not.toContain("DRUG_SAFETY_ICD");
    expect(rules([L("Meloxicam 7,5mg", { icd: "M54.5" })])).toEqual([]);
  });
  it("thuốc phối hợp phải đủ các thành phần: calci + vitamin D3 ở người sỏi thận", () => {
    expect(rules([L("Calci carbonat 500mg + Vitamin D3 200IU", { icd: "N20.0" })])).toContain("DRUG_SAFETY_ICD");
    expect(rules([L("Calci carbonat 500mg", { icd: "N20.0" })])).not.toContain("DRUG_SAFETY_ICD");
  });
  it("không coi dịch vụ xét nghiệm có tên thuốc là thuốc", () => {
    expect(rules([L("Định lượng Insulin", { icd: "E10.1" })])).toEqual([]);
  });
  it("tuổi tối thiểu: levofloxacin dưới 18 tuổi; không có ngày sinh thì không kết luận; diacerein từ 65 tuổi", () => {
    expect(rules([L("Levofloxacin 500mg", { birth_date: "2015-05-01" })])).toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Levofloxacin 500mg", { birth_date: "1990-05-01" })])).not.toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Levofloxacin 500mg")])).not.toContain("DRUG_SAFETY_AGE");
    // Moxifloxacin <18 tuổi (HDSD, chuyên đề TH.450 PL7 #37): cảnh báo MEDIUM; thiếu ngày sinh → không kết luận
    expect(rules([L("Moxifloxacin 400mg", { birth_date: "2015-05-01" })])).toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Moxifloxacin 400mg", { birth_date: "1990-05-01" })])).not.toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Moxifloxacin 400mg")])).not.toContain("DRUG_SAFETY_AGE");
    expect(rules([L("Diacerein 50mg", { birth_date: "1950-01-01", icd: "M17.1" })])).toContain("DRUG_AGE_MAX_DIACEREIN");
  });
  it("QĐ 5948 Bảng 3.1: cặp tuyệt đối mức CAO, cặp có điều kiện mức TRUNG BÌNH, kèm số STT", () => {
    const find = (names: string[]) => runLabDrugChecks(names.map((n, i) => L(n, { item_code: `Z${i}` })) as never).filter((f) => f.rule_code === "DRUG_SAFETY_PAIR");
    const abs = find(["Domperidon 10mg", "Roxithromycin 150mg"]);
    expect(abs).toHaveLength(1); expect(abs[0].risk_level).toBe("HIGH"); expect(abs[0].description).toContain("STT 301");
    const cond = find(["Warfarin 5mg", "Tamoxifen 20mg"]);
    expect(cond.length).toBeGreaterThan(0); expect(cond[0].risk_level).toBe("MEDIUM");
    expect(find(["Domperidon 10mg", "Paracetamol 500mg"])).toEqual([]);
  });
  it("cặp thuốc chống chỉ định phối hợp cùng ngày; khác ngày thì không", () => {
    expect(rules([L("Diclofenac 75mg", { item_code: "D1" }), L("Ketorolac 30mg", { item_code: "D2" })])).toContain("DRUG_SAFETY_PAIR");
    expect(rules([L("Diclofenac 75mg"), L("Ketorolac 30mg", { order_date: "2026-03-05" })])).not.toContain("DRUG_SAFETY_PAIR");
  });
});

describe("PL8 VTYT", () => {
  it("kim luồn tính riêng cùng dịch vụ truyền; thủy tinh thể quá 2", () => {
    expect(rules([L("Truyền tĩnh mạch"), L("Kim luồn tĩnh mạch")])).toContain("LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE");
    expect(rules([L("Thủy tinh thể nhân tạo mềm", { quantity: 3 })])).toContain("VTYT_IOL_OVER_EYES");
  });
});

describe("TT 15/2023 giá máu", () => {
  it("vượt giá tối đa + khoản cộng thêm thì cảnh báo; trong ngưỡng thì không", () => {
    const f = runLabDrugChecks([L("Khối hồng cầu 250 ml", { order_date: "2024-10-01", unit_price: 1_000_000, amount: 1_000_000 })] as never).find((x) => x.rule_code === "BLOOD_PRICE_OVER_MAX");
    expect(f).toBeTruthy(); expect(f?.amount_at_risk).toBeNull(); // chi phí xét nghiệm bắt buộc (Điều 3 khoản 10d, 11) không giới hạn → không quy ra tiền
    expect(rules([L("Khối hồng cầu 250 ml", { order_date: "2024-10-01", unit_price: 700_000, amount: 700_000 })])).not.toContain("BLOOD_PRICE_OVER_MAX");
    expect(rules([L("Khối tiểu cầu 2 đơn vị", { order_date: "2024-10-01", unit_price: 900_000, amount: 900_000 })])).toContain("BLOOD_PRICE_OVER_MAX");
    expect(rules([L("Khối hồng cầu 250 ml", { order_date: "2023-01-01", unit_price: 1_000_000, amount: 1_000_000 })])).not.toContain("BLOOD_PRICE_OVER_MAX");
  });
});

describe("TT 24/2025 thiết bị y tế", () => {
  it("thủy tinh thể nhân tạo vượt 3 triệu từ 01/9/2025", () => {
    const f = runLabDrugChecks([L("Thủy tinh thể nhân tạo mềm", { order_date: "2025-10-01", unit_price: 5_000_000, unit_price_basis: "BH", amount: 5_000_000 })] as never).find((x) => x.rule_code === "VTYT_IOL_OVER_PRICE_CAP");
    expect(f?.amount_at_risk).toBe(2_000_000);
    expect(rules([L("Thủy tinh thể nhân tạo mềm", { order_date: "2025-08-01", unit_price: 5_000_000, amount: 5_000_000 })])).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
    expect(rules([L("Thủy tinh thể nhân tạo mềm", { order_date: "2025-10-01", unit_price: 3_000_000, amount: 3_000_000 })])).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
  });
  it("stent phủ thuốc: 5 stent trong đợt chỉ cảnh báo khi chưa biết từng lần đặt", () => {
    const f = runLabDrugChecks([L("Stent mạch vành phủ thuốc", { order_date: "2025-10-01", quantity: 5, unit_price: 36_000_000, amount: 180_000_000 })] as never).find((x) => x.rule_code === "VTYT_STENT_MULTI_PAYMENT");
    expect(f?.risk_level).toBe("LOW");
    expect(f?.amount_at_risk).toBeNull();
    expect(rules([L("Stent mạch vành phủ thuốc", { order_date: "2025-10-01", quantity: 1, unit_price: 36_000_000, amount: 36_000_000 })])).not.toContain("VTYT_STENT_MULTI_PAYMENT");
    expect(rules([L("Stent mạch vành phủ thuốc", { order_date: "2025-08-01", quantity: 2, unit_price: 36_000_000, amount: 72_000_000 })])).not.toContain("VTYT_STENT_MULTI_PAYMENT");
  });
});

describe("đăng ký", () => {
  it("mọi mã quy tắc đều có nhãn + hướng xử lý và được chạy trong runDvktChecks", () => {
    for (const k of Object.keys(LAB_DRUG_RULE_CODES)) { expect(LAB_DRUG_RULE_GUIDE[k]?.todo, k).toBeTruthy(); expect(DVKT_RULE_CODES[k]).toBe(LAB_DRUG_RULE_CODES[k]); }
    expect(runDvktChecks([L("Tổng phân tích tế bào máu"), L("Huyết đồ")] as never).map((f) => f.rule_code)).toContain("LAB_PAIR_CBC_WITH_HEMATOGRAM");
  });
});

describe("TT 24/2025 trần 45 tháng lương cơ sở", () => {
  const line = (o: object) => ({ case_ref: "LK1", patient_code: "BN", department: "K", icd: null, item_code: "V1", item_name: "Van tim", group_code: "10", quantity: 1, unit_price: 0, amount: 0, order_date: "2026-05-10", ...o });
  it("mốc lương cơ sở theo ngày và cảnh báo khi vượt", () => {
    expect(basicSalaryOn("2026-06-30")).toBe(2_340_000);
    expect(basicSalaryOn("2026-07-01")).toBe(2_530_000);
    const f = (l: object[]) => runLabDrugChecks(l as never).filter((x) => x.rule_code === "VTYT_TOTAL_OVER_45_SALARY");
    expect(f([line({ amount: 110_000_000 })])[0].amount_at_risk).toBeNull();
    expect(f([line({ amount: 105_300_000 })])).toEqual([]);
    expect(f([line({ amount: 110_000_000, order_date: "2026-08-01" })])).toEqual([]);
    expect(f([line({ amount: 60_000_000, item_code: "A" }), line({ amount: 60_000_000, item_code: "B" })]).length).toBe(1);
    expect(f([line({ amount: 200_000_000, order_date: "2025-08-01" })])).toEqual([]);
  });
});

describe("6.68 Cartridge Xpert trong cơ cấu giá xét nghiệm", () => {
  it("cartridge cùng ngày xét nghiệm Xpert → giảm trừ cartridge; khác ngày/không có XN → không", () => {
    const xn = L("Mycobacterium tuberculosis định danh và kháng RMP Xpert"); const ct = L("Cartridge Xpert MTB/RIF");
    expect(rules([xn, ct])).toContain("LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE");
    expect(rules([ct])).not.toContain("LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE");
    expect(rules([xn])).not.toContain("LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE");
  });
});

describe("Cặp dịch vụ cùng ngày không tự xác định tiền", () => {
  it("không tính tiền cả khi có đủ thành tiền, số lượng và đơn giá", () => {
    const amt = (o: object) => runLabDrugChecks([L("Thở máy"), L("Oxy y tế", o as never)]).find((f) => f.rule_code === "LAB_PAIR_OXYGEN_WITH_VENTILATOR")?.amount_at_risk;
    expect(amt({ unit_price: 500, quantity: null, amount: null })).toBeNull();
    expect(amt({ unit_price: 500, quantity: 2, amount: NaN })).toBeNull();
    expect(amt({ unit_price: 500, quantity: 2, amount: -1 })).toBeNull();
    expect(amt({ unit_price: 500, quantity: 2, amount: null })).toBeNull();
    expect(amt({ unit_price: 500, quantity: 2, amount: 900 })).toBeNull();
  });
});


it("stent không suy diễn giảm trừ giữa hai lần can thiệp trong cùng đợt", () => {
  const f = runLabDrugChecks([L("Stent mạch vành phủ thuốc", {order_date:"2026-07-01",quantity:1,unit_price:36_000_000,amount:36_000_000}),L("Stent mạch vành phủ thuốc", {order_date:"2026-07-03",quantity:1,unit_price:36_000_000,amount:36_000_000})] as never).find(x=>x.rule_code==="VTYT_STENT_MULTI_PAYMENT");
  expect(f?.amount_at_risk).toBeNull();
});

describe("TT39 — SCC và khoảng cách xét nghiệm chỉ sàng lọc", () => {
  it("SCC không tính tiền và không loại ung thư vòm họng chỉ vì ngoài C34/C53", () => {
    const code = "LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER";
    const f = runLabDrugChecks([L("Định lượng SCC", { icd: "J20" })] as never).find(x => x.rule_code === code);
    expect(f).toBeDefined();
    expect(f?.amount_at_risk).toBeNull();
    for (const icd of ["C11", "C15", "C32", "C44", "C53", "C34"]) expect(rules([L("Định lượng SCC", { icd })])).not.toContain(code);
    expect(rules([L("Định lượng SCC")])).not.toContain(code);
  });
  it.each([
    ["HbA1c", "E11", "LAB_INTERVAL_HBA1C_90D"],
    ["HBV đo tải lượng", "B18.1", "LAB_INTERVAL_HBV_VIRAL_LOAD_90D"],
    ["HCV đo tải lượng", "B18.2", "LAB_INTERVAL_HCV_VIRAL_LOAD_140D"],
    ["Định lượng Ferritin", "Z99.2", "LAB_INTERVAL_DIALYSIS_3M"],
  ])("%s: khoảng cách ngắn không tự tính tiền", (name, icd, code) => {
    const rows = [L(name, { icd, case_ref: "A", order_date: "2026-03-01" }), L(name, { icd, case_ref: "B", order_date: "2026-03-20" })];
    const f = runLabDrugChecks(rows as never).find(x => x.rule_code === code);
    expect(f).toBeDefined();
    expect(f?.amount_at_risk).toBeNull();
    expect(f?.risk_level).toBe("LOW");
  });
});

describe("HbA1c interval data integrity", () => {
  const code = "LAB_INTERVAL_HBA1C_90D";
  const first = () => L("HbA1c", { case_ref: "A", patient_code: " BN1 ", icd: "E11", order_date: "2026-03-01" });
  const second = (o: object = {}) => L("HbA1c", { case_ref: "B", patient_code: "bn1", icd: "E11", order_date: "2026-05-26", ...o });
  it("normalizes identity and flags 86 days, not 87 days", () => {
    const f = runLabDrugChecks([first(), second()] as never).find(x => x.rule_code === code);
    expect(f?.risk_level).toBe("LOW");
    expect(f?.amount_at_risk).toBeNull();
    expect(rules([first(), second({ order_date: "2026-05-27" })])).not.toContain(code);
  });
  it.each(["2026-02-30", "2026-04-31", "2026-5-01", "", null])("ignores invalid or missing date %s", order_date => {
    expect(rules([first(), second({ order_date })])).not.toContain(code);
  });
  it("does not join a different patient or blank patient identity", () => {
    for (const patient_code of ["BN2", " ", null]) expect(rules([first(), second({ patient_code })])).not.toContain(code);
  });
});

describe("All remaining interval screens require independent payment evidence", () => {
  it.each([
    ["Định lượng Cholesterol toàn phần", "E78", "LIPID_PANEL_60D", "2026-03-05"],
    ["Định lượng AST", "E11", "LIVER_ENZYME_90D_CHRONIC", "2026-03-05"],
    ["Tổng phân tích tế bào máu", "E11", "CBC_180D_CHRONIC", "2026-03-05"],
    ["Định lượng Creatinin", "J20", "CREATININE_1Y_NO_KIDNEY", "2026-03-05"],
    ["Định lượng AFP", "C22", "AFP_90D_NO_LIVER_CA", "2026-03-05"],
    ["Định lượng Acid uric", "M10", "URIC_ACID_90D", "2026-03-05"],
    ["Tổng phân tích tế bào máu", "Z99.2", "DIALYSIS_CBC_30D", "2026-03-05"],
    ["Định lượng Cholesterol toàn phần", "Z99.2", "DIALYSIS_6M", "2026-03-05"],
    ["uACR", "E11", "UACR_90D", "2026-03-05"],
    ["Palonosetron 0,25mg", "C50", "PALONOSETRON_7D", "2026-03-05"],
    ["Ranibizumab", "H35", "RANIBIZUMAB_28D", "2026-03-05"],
  ])("%s / %s / %s: only nonfinancial screening", (name, icd, id, day) => {
    const code = "LAB_INTERVAL_" + id;
    const rows = [L(name, { icd, case_ref: "A", order_date: "2026-03-01" }), L(name, { icd, case_ref: "B", order_date: day })];
    const f = runLabDrugChecks(rows as never).find(x => x.rule_code === code);
    expect(f).toBeDefined();
    expect(f?.risk_level).toBe("LOW");
    expect(f?.amount_at_risk).toBeNull();
  });
});

describe("ICD and drug safety are independent of payment determination", () => {
  it.each([
    ["Định lượng Pro-GRP", { icd: "J18" }, "LAB_NEED_PRO_GRP_NO_SCLC"],
    ["Định lượng Troponin T hs", { icd: "K29" }, "LAB_NEED_TROPONIN_NO_CARDIAC"],
    ["Vi khuẩn nuôi cấy và định danh hệ thống tự động", {}, "LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC"],
    ["Meloxicam 7,5mg", { icd: "J45.9" }, "DRUG_SAFETY_ICD"],
    ["Levofloxacin 500mg", { birth_date: "2015-05-01" }, "DRUG_SAFETY_AGE"],
    ["Diacerein 50mg", { birth_date: "1950-01-01", icd: "M17.1" }, "DRUG_AGE_MAX_DIACEREIN"],
  ] as const)("%s: retains warning without financial amount", (name, data, code) => {
    const f = runLabDrugChecks([L(name, data)] as never).find(x => x.rule_code === code);
    expect(f).toBeDefined();
    expect(f?.amount_at_risk).toBeNull();
    if (code === "DRUG_SAFETY_ICD" || code === "DRUG_AGE_MAX_DIACEREIN") expect(f?.risk_level).toBe("HIGH");
  });
});

describe("quy tắc thuốc theo hướng dẫn sử dụng — kiểm thử trực tiếp (không phải điều kiện thanh toán BHYT)", () => {
  const f = (rows: object[], code: string) => runLabDrugChecks(rows as never).filter((x) => x.rule_code === code);
  const day = (d: number) => `2026-03-${String(d).padStart(2, "0")}`;
  it("Lucentis/ranibizumab: phân biệt cùng một mắt; khác mắt không báo; không xác định được mắt thì báo cần đối chiếu", () => {
    const inj = (name: string, d: number, ca = "A") => L(name, { case_ref: ca, order_date: day(d), icd: "H35" });
    const C = "LAB_INTERVAL_RANIBIZUMAB_28D";
    // cùng mắt phải, cách 14 ngày → báo
    const same = f([inj("Lucentis 0,23ml (mắt phải)", 1), inj("Lucentis 0,23ml (mắt phải)", 15, "B")], C);
    expect(same).toHaveLength(1); expect(same[0].description).toContain("bên mắt phải"); expect(same[0].amount_at_risk).toBeNull();
    // hai mắt khác nhau cách 14 ngày → KHÔNG báo
    expect(f([inj("Lucentis (mắt phải)", 1), inj("Lucentis (mắt trái)", 15, "B")], C)).toHaveLength(0);
    // cùng mắt nhưng đủ 28 ngày → không báo; 27 ngày → báo
    expect(f([inj("Lucentis (mắt trái)", 1), inj("Lucentis (mắt trái)", 29, "B")], C)).toHaveLength(0);
    expect(f([inj("Lucentis (mắt trái)", 1), inj("Lucentis (mắt trái)", 28, "B")], C)).toHaveLength(1);
    // không ghi mắt → vẫn cần đối chiếu nhưng nói rõ chưa xác định bên mắt
    const unk = f([inj("Lucentis 0,23ml", 1), inj("Lucentis 0,23ml", 10, "B")], C);
    expect(unk).toHaveLength(1); expect(unk[0].description).toContain("KHÔNG xác định được bên mắt");
    // P rồi T rồi P: lần P thứ hai so với lần P đầu (28 ngày trở lên → không báo), không bị lần T chen giữa che mất
    expect(f([inj("Lucentis (mắt phải)", 1), inj("Lucentis (mắt trái)", 10, "B"), inj("Lucentis (mắt phải)", 20, "C")], C)).toHaveLength(1);
    expect(f([inj("Lucentis (mắt phải)", 1), inj("Lucentis (mắt trái)", 10, "B"), inj("Lucentis (mắt phải)", 29, "C")], C)).toHaveLength(0);
  });
  it("Palonosetron: lặp liều dưới 7 ngày — biên 6/7 ngày", () => {
    const p = (d: number, ca: string) => L("Palonosetron 0,25mg", { case_ref: ca, order_date: day(d), icd: "C50" });
    const C = "LAB_INTERVAL_PALONOSETRON_7D";
    expect(f([p(1, "A"), p(7, "B")], C)).toHaveLength(1);
    expect(f([p(1, "A"), p(8, "B")], C)).toHaveLength(0);
    expect(f([p(1, "A"), p(1, "B")], C)).toHaveLength(0);
    expect(f([p(1, "A"), p(2, "B")], C)[0].amount_at_risk).toBeNull();
  });
  it("Colistin dưới 2 tháng tuổi: 1,9 tháng báo; 2 tháng không; thiếu ngày sinh không kết luận", () => {
    const C = "DRUG_AGE_COLISTIN_UNDER_2_MONTHS";
    const c = (birth: string | null) => L("Colistin 1MIU", { birth_date: birth, order_date: "2026-03-10" });
    expect(f([c("2026-01-20")], C)).toHaveLength(1);
    expect(f([c("2026-01-10")], C)).toHaveLength(0);
    expect(f([c(null)], C)).toHaveLength(0);
  });
  it("Meglumin natri succinat: ngày 11 không báo, ngày 12 báo, không báo tiền", () => {
    const C = "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS";
    const m = (n: number) => Array.from({ length: n }, (_, i) => L("Reamberin 1,5% (meglumin natri succinat)", { order_date: day(i + 1) }));
    expect(f(m(11), C)).toHaveLength(0);
    const r = f(m(12), C); expect(r).toHaveLength(1); expect(r[0].amount_at_risk).toBeNull();
  });
});
