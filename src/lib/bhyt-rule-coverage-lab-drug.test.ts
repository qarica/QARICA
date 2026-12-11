import { describe, expect, it } from "vitest";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";

// Mỗi quy tắc xét nghiệm/thuốc/VTYT/máu: một test bắt đúng + ít nhất một test không bắt nhầm.
let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const run = (l: object[]) => runLabDrugChecks(l as never);
const codes = (l: object[]) => run(l).map((f) => f.rule_code);

const PAIRS: [string, string, string, "b" | "cheaper"][] = [
  ["CBC_WITH_MANUAL_PLATELET", "Tổng phân tích tế bào máu ngoại vi", "Số lượng và độ tập trung tiểu cầu thủ công", "b"],
  ["RETICULOCYTE_WITH_HEMATOGRAM_MARROW", "Huyết đồ", "Hồng cầu lưới", "b"],
  ["BACTERIAL_CULTURE_WITH_GRAM_STAIN", "Vi khuẩn nuôi cấy và định danh", "Vi khuẩn nhuộm soi", "b"],
  ["IONIZED_CALCIUM_WITH_TOTAL_CALCIUM", "Định lượng Calci toàn phần", "Calci ion hóa", "b"],
  ["BLOOD_GAS_WITH_ELECTROLYTE_LACTATE", "Khí máu", "Điện giải đồ", "b"],
  ["DENGUE_NS1_WITH_IGM_IGG", "Dengue virus NS1Ag test nhanh", "Dengue virus IgM IgG test nhanh", "cheaper"],
  ["CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR", "Nhuộm soi dịch âm đạo", "Chlamydia test nhanh", "b"],
  ["HP_RAPID_WITH_STOMACH_ENDOSCOPY", "Nội soi dạ dày", "Helicobacter pylori Ag test nhanh", "b"],
  ["HP_GIEMSA_WITH_STOMACH_BIOPSY", "Nội soi dạ dày có sinh thiết", "Nhuộm Giemsa phát hiện HP", "b"],
  ["ANTICOAGULANT_IN_DIALYSIS", "Thận nhân tạo", "Heparin 5000 UI", "b"],
  ["MRI_CONTRAST_IN_PRICE", "Chụp cộng hưởng từ có thuốc cản quang", "Dotarem 15ml", "b"],
];
describe("LAB_PAIR — cặp không thanh toán đồng thời", () => {
  for (const [id, a, b, drop] of PAIRS) {
    const code = `LAB_PAIR_${id}`;
    it(code, () => {
      const la = L(a, { item_code: "A1", unit_price: 100, amount: 100 });
      const lb = L(b, { item_code: "B1", unit_price: 300, amount: 300 });
      const f = run([la, lb]).filter((x) => x.rule_code === code);
      expect(f.length).toBe(1);
      expect(f[0].item_code).toBe(drop === "cheaper" ? "A1" : "B1");
      expect(codes([la])).not.toContain(code);
      expect(codes([lb])).not.toContain(code);
      expect(codes([la, { ...lb, order_date: "2026-03-02" }])).not.toContain(code);
      expect(codes([la, { ...lb, case_ref: "LK2" }])).not.toContain(code);
    });
  }
});

// Khoảng cách giữa hai lần làm: hai ca khác nhau của cùng một người bệnh.
const INTERVALS: [string, string, string | null, number, number][] = [
  // [id, tên, ICD của cả hai ca, khoảng ngắn (phải bắt), khoảng đủ dài (không bắt)]
  ["CBC_180D_CHRONIC", "Tổng phân tích tế bào máu ngoại vi", "E11", 100, 200],
  ["CREATININE_1Y_NO_KIDNEY", "Định lượng Creatinin", "J20", 100, 400],
  ["HBV_VIRAL_LOAD_90D", "HBV đo tải lượng", "B18", 30, 100],
  ["AFP_90D_NO_LIVER_CA", "Định lượng AFP", "K76", 30, 100],
  ["URIC_ACID_90D", "Định lượng Acid uric", "M10", 30, 100],
  ["DIALYSIS_CBC_30D", "Tổng phân tích tế bào máu ngoại vi", "N18.5", 10, 40],
  ["UACR_90D", "Định lượng uACR", "J20", 30, 100],
  ["RANIBIZUMAB_28D", "Lucentis 10mg/ml", "H35", 10, 40],
];
const addDays = (d: string, k: number) => new Date(Date.parse(`${d}T00:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);
describe("LAB_INTERVAL — khoảng cách tối thiểu giữa hai lần", () => {
  for (const [id, name, icd, short, long] of INTERVALS) {
    const code = `LAB_INTERVAL_${id}`;
    it(code, () => {
      const first = L(name, { case_ref: "A", order_date: "2026-01-01", icd });
      expect(codes([first, L(name, { case_ref: "B", order_date: addDays("2026-01-01", short), icd })])).toContain(code);
      expect(codes([first, L(name, { case_ref: "B", order_date: addDays("2026-01-01", long), icd })])).not.toContain(code);
      expect(codes([first])).not.toContain(code);
    });
  }
  it("AFP: có ung thư gan (C22) thì ngưỡng là 30 ngày, không phải 90", () => {
    const a = (icd: string, gap: number) => codes([L("Định lượng AFP", { case_ref: "A", order_date: "2026-01-01", icd }), L("Định lượng AFP", { case_ref: "B", order_date: addDays("2026-01-01", gap), icd })]);
    expect(a("C22", 40)).not.toContain("LAB_INTERVAL_AFP_90D_NO_LIVER_CA");
    expect(a("C22", 20)).toContain("LAB_INTERVAL_AFP_90D_NO_LIVER_CA");
    expect(a("K76", 40)).toContain("LAB_INTERVAL_AFP_90D_NO_LIVER_CA");
  });
});

describe("LAB_NEED — thiếu điều kiện đi kèm", () => {
  it("LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE", () => {
    expect(codes([L("HBsAg test nhanh", { icd: "J20" })])).toContain("LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE");
    expect(codes([L("HBsAg test nhanh", { icd: "B18" })])).not.toContain("LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE");
  });
  it("LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL", () => {
    expect(codes([L("Vi nấm nuôi cấy và định danh")])).toContain("LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL");
    expect(codes([L("Vi nấm nuôi cấy và định danh"), L("Fluconazol 150mg")])).not.toContain("LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL");
  });
  it("LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION", () => {
    expect(codes([L("Định nhóm máu hệ ABO, Rh")])).toContain("LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION");
    expect(codes([L("Định nhóm máu hệ ABO, Rh"), L("Phẫu thuật cắt ruột thừa")])).not.toContain("LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION");
  });
  it("LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION", () => {
    expect(codes([L("Thời gian prothrombin", { icd: "J20" })])).toContain("LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION");
    expect(codes([L("Thời gian prothrombin", { icd: "D68" })])).not.toContain("LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION");
    expect(codes([L("Thời gian prothrombin", { icd: "J20" }), L("Truyền khối hồng cầu")])).not.toContain("LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION");
  });
});

// Thuốc theo ICD: DRUG_INDIC_* (ICD của ca không nằm trong nhóm được chỉ định) và DRUG_CONTRA_* (ICD của ca nằm trong nhóm chống chỉ định).
const INDIC: [string, string, string][] = [
  ["COMPOUND_NUTRITION_RENAL_ORAL", "Ketosteril 600mg", "N18"],
  ["NIMODIPINE_NOT_SAH", "Nimodipin 30mg", "I60"],
  ["PIRACETAM_INJ_NOT_MYOCLONUS", "Piracetam 1g tiêm", "G25.3"],
  ["VINPOCETINE_NOT_VASCULAR_DEMENTIA", "Vinpocetin 5mg", "F01"],
  ["THIOCTIC_NOT_DIABETIC_NEUROPATHY", "Acid thioctic 600mg", "E11.4"],
  ["ALFUZOSIN_NOT_BPH", "Alfuzosin 10mg", "N40"],
  ["ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY", "L-Ornithin L-Aspartat 5g", "K72"],
  ["AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", "Aminoleban 500ml", "K72"],
  ["SILYMARIN_NOT_LIVER", "Silymarin 140mg", "K76"],
  ["MECLOFENOXATE_OUT_OF_SCOPE", "Meclofenoxat 250mg", "R54"],
  ["PEPTIDE_NEURO_OUT_OF_SCOPE", "Citicolin 1000mg tiêm", "I63"],
  ["ACID_SUPPRESSION_NO_GI_DX", "Pantoprazol 40mg", "K29"],
];
describe("DRUG_INDIC — thuốc ngoài chỉ định theo ICD", () => {
  for (const [id, name, okIcd] of INDIC) {
    const code = `DRUG_INDIC_${id}`;
    it(code, () => {
      expect(codes([L(name, { icd: "J20" })])).toContain(code);
      expect(codes([L(name, { icd: okIcd })])).not.toContain(code);
      expect(codes([L(name)])).not.toContain(code); // ca không có ICD → không đủ căn cứ để kết luận
    });
  }
});
const CONTRA: [string, string, string, string][] = [
  ["DIACEREIN_OUT_OF_SCOPE", "Diacerein 50mg", "K74", "M17"],
  ["CORYOL_CONTRAINDICATED", "Coryol 6.25mg", "I50", "J20"],
  ["URSODEOXYCHOLIC_CONTRAINDICATED", "Ursodeoxycholic acid 250mg", "K81.0", "J20"],
  ["METFORMIN_CONTRAINDICATED", "Metformin 500mg", "N17", "J20"],
  ["IVABRADINE_CONTRAINDICATED", "Ivabradin 5mg", "I21", "J20"],
  ["GLICLAZIDE_METFORMIN_CONTRAINDICATED", "Gliclazid + Metformin 80mg/500mg", "K72", "J20"],
  ["DICLOFENAC_CONTRAINDICATED", "Diclofenac 75mg", "I50", "J20"],
  ["CALCIUM_VITAMIN_D_CONTRAINDICATED", "Calci + vitamin D3", "E83.5", "J20"],
];
describe("DRUG_CONTRA — thuốc có chống chỉ định theo ICD", () => {
  for (const [id, name, badIcd, okIcd] of CONTRA) {
    const code = `DRUG_CONTRA_${id}`;
    it(code, () => {
      expect(codes([L(name, { icd: badIcd })])).toContain(code);
      expect(codes([L(name, { icd: okIcd })])).not.toContain(code);
    });
  }
});

describe("Phản ứng hòa hợp và globulin", () => {
  it("LAB_CROSSMATCH_OVER_UNITS", () => {
    expect(codes([L("Phản ứng hòa hợp ở 22 độ", { quantity: 3 }), L("Truyền khối hồng cầu 250ml", { quantity: 1 })])).toContain("LAB_CROSSMATCH_OVER_UNITS");
    expect(codes([L("Phản ứng hòa hợp ở 22 độ", { quantity: 1 }), L("Truyền khối hồng cầu 250ml", { quantity: 1 })])).not.toContain("LAB_CROSSMATCH_OVER_UNITS");
    expect(codes([L("Phản ứng hòa hợp ở 22 độ", { quantity: 3 })])).not.toContain("LAB_CROSSMATCH_OVER_UNITS");
  });
  it("LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN", () => {
    const base = [L("Định lượng Protein toàn phần"), L("Định lượng Albumin")];
    expect(codes([...base, L("Định lượng Globulin")])).toContain("LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN");
    expect(codes([L("Định lượng Protein toàn phần"), L("Định lượng Globulin")])).not.toContain("LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN");
    expect(codes([...base, L("Định lượng Globulin", { order_date: "2026-03-05" })])).not.toContain("LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN");
  });
});
