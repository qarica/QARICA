import { describe, expect, it } from "vitest";
import { runLabDrugChecks, unitsPerDose, clavulanicMgPerUnit, withDrugBrandAliases, LAB_DRUG_RULE_GUIDE } from "./bhyt-lab-drug-rules";
import { runDvktChecks, DVKT_RULE_GUIDE } from "./bhyt-dvkt-rules";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

// Bộ chuyên đề v4 (18/12/2026): 5 thay đổi theo 27 chuyên đề BHXH đã xuất toán tại bệnh viện.
let n = 0;
const D = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: `C${++n}`, item_name: name, group_code: "4", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const drug = (l: object[]) => runLabDrugChecks(l as never).map((f) => f.rule_code);
const S = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: name.slice(0, 6), item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, ...o });
const dvkt = (l: object[]) => runDvktChecks(l as never).map((f) => f.rule_code);

describe("1. bật lại 7 quy tắc thuốc và biệt dược trong chuyên đề", () => {
  it("7 quy tắc thuốc bật mặc định", () => {
    const by = new Map(buildRuleCatalog().map((r) => [r.code, r]));
    for (const c of ["DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED", "DRUG_DOSE_OVER_LABEL_MAX", "DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE", "DRUG_INDIC_SGLT2_NOT_DM_CKD_HF", "DRUG_INDIC_SILYMARIN_NOT_LIVER", "DRUG_SAFETY_AGE", "DRUG_SAFETY_ICD"]) {
      expect(by.get(c)?.default_enabled, c).toBe(true);
    }
  });
  it("biệt dược được nối tên hoạt chất, không lặp khi tên đã có hoạt chất", () => {
    expect(withDrugBrandAliases("ozanier 500mg")).toBe("ozanier 500mg levofloxacin");
    expect(withDrugBrandAliases("voltaren 75mg")).toBe("voltaren 75mg diclofenac");
    expect(withDrugBrandAliases("neurontin 300mg")).toBe("neurontin 300mg gabapentin");
    expect(withDrugBrandAliases("zaromax 250")).toBe("zaromax 250 azithromycin");
    expect(withDrugBrandAliases("forxiga 10mg dapagliflozin")).toBe("forxiga 10mg dapagliflozin");
    expect(withDrugBrandAliases("paracetamol 500mg")).toBe("paracetamol 500mg");
  });
  it("Voltaren (TH97) ở người bệnh suy tim bị bắt như Diclofenac", () => {
    expect(drug([D("Voltaren 75mg", { icd: "I50.0" })])).toContain("DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED");
    expect(drug([D("Voltaren 75mg", { icd: "M17.0" })])).not.toContain("DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED");
  });
  it("Neurontin (TH_TP08) ngoài chỉ định bị bắt như Gabapentin", () => {
    expect(drug([D("Neurontin 300mg", { icd: "J18.9" })])).toContain("DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE");
  });
  it("Silygamma (TH65/TH_TP20) khi không có bệnh gan", () => {
    expect(drug([D("Silygamma 150mg", { icd: "J18.9" })])).toContain("DRUG_INDIC_SILYMARIN_NOT_LIVER");
    expect(drug([D("Silygamma 150mg", { icd: "K74.6" })])).not.toContain("DRUG_INDIC_SILYMARIN_NOT_LIVER");
  });
  it("Zaromax (TH_TP03): hàm lượng lấy từ HAM_LUONG khi tên không ghi mg; tổng đợt quá 1.500 mg", () => {
    expect(drug([D("Zaromax 250", { strength: "250mg", quantity: 7 })])).toContain("DRUG_DOSE_OVER_LABEL_MAX");
    expect(drug([D("Zaromax 250", { strength: "250mg", quantity: 6 })])).not.toContain("DRUG_DOSE_OVER_LABEL_MAX");
  });
});

describe("5. chống chỉ định Levofloxacin (Ozanier) và Hoastex-S", () => {
  it("Ozanier (TH42): động kinh G40 và người dưới 18 tuổi", () => {
    expect(drug([D("Ozanier 500mg", { icd: "G40.9" })])).toContain("DRUG_SAFETY_ICD");
    expect(drug([D("Ozanier 500mg", { icd: "J18.9", age_years: 15 })])).toContain("DRUG_SAFETY_AGE");
    expect(drug([D("Ozanier 500mg", { icd: "J18.9", age_years: 40 })])).not.toContain("DRUG_SAFETY_AGE");
  });
  it("Hoastex-S (TH_TP22) ở người bệnh đái tháo đường E10–E14", () => {
    const f = runLabDrugChecks([D("Hoastex-S", { icd: "E11.9" })] as never).filter((x) => x.rule_code === "DRUG_SAFETY_ICD");
    expect(f).toHaveLength(1);
    expect(f[0].description).toContain("TH_TP22");
    expect(drug([D("Hoastex-S", { icd: "J20.9" })])).not.toContain("DRUG_SAFETY_ICD");
  });
});

describe("4. hai quy tắc thuốc mới", () => {
  it("đọc liều mỗi lần từ LIEU_DUNG", () => {
    expect(unitsPerDose("1 viên/lần * 2 lần/ngày")).toBe(1);
    expect(unitsPerDose("2 viên/lần x 2 lần/ngày")).toBe(2);
    expect(unitsPerDose("1/2 viên/lần * 2 lần/ngày")).toBe(0.5);
    expect(unitsPerDose("0,5 viên/lần")).toBe(0.5);
    expect(unitsPerDose("nửa viên/lần")).toBe(0.5);
    expect(unitsPerDose("uống sau ăn")).toBeNull();
    expect(unitsPerDose(null)).toBeNull();
  });
  it("tách hàm lượng acid clavulanic", () => {
    expect(clavulanicMgPerUnit({ item_name: "Curam 1000mg", strength: "875mg + 125mg" })).toBe(125);
    expect(clavulanicMgPerUnit({ item_name: "Amoxicillin/Acid clavulanic 500mg/125mg", strength: null })).toBe(125);
    expect(clavulanicMgPerUnit({ item_name: "Curam 1000mg", strength: "1000mg" })).toBeNull();
    expect(clavulanicMgPerUnit({ item_name: "Augmentin bột pha hỗn dịch", strength: "250mg/31,25mg/5ml" })).toBeNull();
  });
  it("DRUG_CLAVULANIC_OVER_200MG (TH_TP02): 2 viên Curam 1000 mỗi lần = 250 mg acid clavulanic", () => {
    expect(drug([D("Curam 1000mg", { strength: "875mg + 125mg", dose_text: "2 viên/lần * 2 lần/ngày" })])).toContain("DRUG_CLAVULANIC_OVER_200MG");
    expect(drug([D("Curam 1000mg", { strength: "875mg + 125mg", dose_text: "1 viên/lần * 2 lần/ngày" })])).not.toContain("DRUG_CLAVULANIC_OVER_200MG");
    expect(drug([D("Curam 1000mg", { strength: "875mg + 125mg" })])).not.toContain("DRUG_CLAVULANIC_OVER_200MG");
  });
  it("DRUG_SR_XR_MR_SPLIT_DOSE (TH_TP26): thuốc giải phóng kéo dài kê nửa viên", () => {
    expect(drug([D("Nifedipin T20 Retard", { dose_text: "1/2 viên/lần * 2 lần/ngày" })])).toContain("DRUG_SR_XR_MR_SPLIT_DOSE");
    expect(drug([D("Dalekine 500", { quantity: 7.5 })])).toContain("DRUG_SR_XR_MR_SPLIT_DOSE");
    expect(drug([D("Diamicron MR 30mg", { dosage_form: "Viên nén giải phóng biến đổi", dose_text: "0,5 viên/lần" })])).toContain("DRUG_SR_XR_MR_SPLIT_DOSE");
    expect(drug([D("Nifedipin T20 Retard", { dose_text: "1 viên/lần * 2 lần/ngày" })])).not.toContain("DRUG_SR_XR_MR_SPLIT_DOSE");
    expect(drug([D("Amlodipin 5mg", { dose_text: "1/2 viên/lần" })])).not.toContain("DRUG_SR_XR_MR_SPLIT_DOSE");
  });
  it("hai quy tắc mới có hướng dẫn và nêu chuyên đề", () => {
    expect(LAB_DRUG_RULE_GUIDE.DRUG_CLAVULANIC_OVER_200MG.todo).toContain("TH_TP02");
    expect(LAB_DRUG_RULE_GUIDE.DRUG_SR_XR_MR_SPLIT_DOSE.todo).toContain("TH_TP26");
  });
});

describe("2. khôi phục DVKT_BIOPSY_WITHOUT_PATHOLOGY (KT64)", () => {
  it("nội soi có sinh thiết mà ca không có giải phẫu bệnh thì cảnh báo tham khảo, không tính tiền", () => {
    const f = runDvktChecks([S("Nội soi ổ bụng sinh thiết")] as never).filter((x) => x.rule_code === "DVKT_BIOPSY_WITHOUT_PATHOLOGY");
    expect(f).toHaveLength(1);
    expect(f[0].risk_level).toBe("LOW");
    expect(f[0].amount_at_risk).toBeNull();
    expect(dvkt([S("Nội soi đại tràng có sinh thiết"), S("Xét nghiệm mô bệnh học")])).not.toContain("DVKT_BIOPSY_WITHOUT_PATHOLOGY");
    expect(dvkt([S("Nội soi đại tràng không sinh thiết")])).not.toContain("DVKT_BIOPSY_WITHOUT_PATHOLOGY");
    expect(DVKT_RULE_GUIDE.DVKT_BIOPSY_WITHOUT_PATHOLOGY.todo).toContain("KT64");
  });
});

describe("3. KT01_19: nội soi đại tràng cắt polyp cùng nội soi đại tràng thường", () => {
  it("bắt cặp tên \"đại tràng\" và cặp lẫn \"đại tràng\"/\"đại trực tràng\"", () => {
    expect(dvkt([S("Nội soi đại tràng cắt polyp", { item_code: "A" }), S("Nội soi đại tràng không sinh thiết", { item_code: "B" })])).toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
    expect(dvkt([S("Nội soi đại trực tràng ống mềm cắt polyp", { item_code: "A" }), S("Nội soi đại tràng ống mềm không sinh thiết", { item_code: "B" })])).toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
  });
  it("không ghép cơ quan khác nhau", () => {
    expect(dvkt([S("Nội soi đại tràng cắt polyp", { item_code: "A" }), S("Nội soi thực quản dạ dày tá tràng", { item_code: "B" })])).not.toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
  });
});
