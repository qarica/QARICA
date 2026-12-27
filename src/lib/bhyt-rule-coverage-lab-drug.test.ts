import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { countAgeUnassessable, countDrugRouteUnknown, drugRouteOf, runLabDrugChecks } from "./bhyt-lab-drug-rules";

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
  ["DIALYSIS_3M", "Định lượng Ferritin", "Z99.2", 30, 100],
  ["DIALYSIS_6M", "Định lượng Cholesterol toàn phần", "Z99.2", 100, 200],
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
  ["ALBUMIN_NOT_SHOCK_ARDS", "Albumin 20% 50ml (Albutein)", "R57"],
  ["GALANMER_NOT_B12_ANEMIA", "Galanmer 1500mcg", "D51.0"],
  ["OBIKITON_NOT_MALNUTRITION", "Obikiton 100mg", "E44.0"],
  ["CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX", "A.T Calcium 300", "E58"],
  ["PIRACETAM_INJ_NOT_MYOCLONUS", "Piracetam 1g tiêm", "G25.3"],
  ["VINPOCETINE_NOT_VASCULAR_DEMENTIA", "Vinpocetin 5mg tiêm", "F01"],
  ["THIOCTIC_NOT_DIABETIC_NEUROPATHY", "Acid thioctic 600mg", "E11.4"],
  ["ALFUZOSIN_NOT_BPH", "Alfuzosin 10mg", "N40"],
  ["ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY", "L-Ornithin L-Aspartat 5g", "K72"],
  ["AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", "Aminoleban 500ml", "K72"],
  ["SILYMARIN_NOT_LIVER", "Silymarin 140mg", "K76"],
  ["MECLOFENOXATE_OUT_OF_SCOPE", "Meclofenoxat 250mg", "R54"],
  ["PEPTIDE_NEURO_OUT_OF_SCOPE", "Citicolin 1000mg tiêm", "I63"],
  ["ACID_SUPPRESSION_NO_GI_DX", "Pantoprazol 40mg", "K29"],
  ["GINKGO_OUT_OF_SCOPE", "Ginkgo biloba 120mg", "H81"],
  ["GLUTATHIONE_OUT_OF_SCOPE", "Glutathion 600mg", "C34"],
  ["GALANTAMINE_INJ_OUT_OF_SCOPE", "Galantamin 2,5mg/ml tiêm", "G82"],
  ["GALANTAMINE_ORAL_NOT_ALZHEIMER", "Galantamin 4mg viên uống", "G30"],
  ["TACROLIMUS_OUT_OF_SCOPE", "Tacrolimus 1mg", "Z94"],
  ["RITUXIMAB_NOT_NHL", "Rituximab 500mg", "C83"],
  ["ZOLEDRONIC_OUT_OF_SCOPE", "Acid zoledronic 5mg/100ml", "M81"],
  ["IMMUNE_GLOBULIN_OUT_OF_SCOPE", "Immune globulin 5g/100ml", "D69.3"],
  ["GABAPENTIN_PREGABALIN_OUT_OF_SCOPE", "Gabapentin 300mg", "G40"],
  ["ITOPRIDE_NOT_GASTRITIS", "Itoprid 50mg", "K29"],
  ["OSELTAMIVIR_NOT_INFLUENZA", "Oseltamivir 75mg", "J10"],
  ["PROSTATE_HERBAL_NOT_BPH", "Permixon 160mg", "N40"],
  ["SGLT2_NOT_DM_CKD_HF", "Dapagliflozin 10mg", "E11"],
  ["FLUNARIZINE_NOT_MIGRAINE", "Flunarizin 5mg", "G43"],
  ["TRIMETAZIDINE_NOT_ANGINA", "Vastarel MR 35mg (trimetazidin)", "I25"],
  ["TOLPERISONE_NOT_POST_STROKE_SPASTICITY", "Mydocalm 150mg (tolperison)", "I69.3"],
  ["ERLOTINIB_NOT_NSCLC", "Erlotinib 150mg", "C34.9"],
  ["TRASTUZUMAB_NOT_HER2_CANCER", "Trastuzumab 440mg (Herceptin)", "C50.9"],
  ["SORAFENIB_NOT_HCC_THYROID", "Sorafenib 200mg (Nexavar)", "C22.0"],
  ["SILIBININ_NOT_MUSHROOM_POISONING", "Silibinin 350mg tiêm", "T62.0"],
  ["SUCCIMER_NOT_LEAD_POISONING", "Succimer 100mg", "T56.0"],
  ["SUGAMMADEX_NO_QUALIFYING_DX", "Sugammadex 200mg (Bridion)", "J44.9"],
  ["GEFITINIB_NOT_NSCLC", "Gefitinib 250mg", "C34.9"],
  ["IMATINIB_NOT_CML_GIST", "Imatinib 400mg", "C92.1"],
  ["NILOTINIB_NOT_CML", "Nilotinib 200mg", "C92.1"],
  ["BENDAMUSTINE_OUT_OF_SCOPE", "Bendamustin 100mg", "C91.1"],
  ["CETUXIMAB_OUT_OF_SCOPE", "Cetuximab 500mg", "C18.9"],
  ["VALGANCICLOVIR_NOT_CMV_TRANSPLANT", "Valganciclovir 450mg", "B25.9"],
  ["APIXABAN_NOT_COVID", "Apixaban 5mg", "U07.1"],
  ["MOLNUPIRAVIR_NOT_COVID", "Molnupiravir 200mg", "U07.1"],
  ["ELTROMBOPAG_NOT_ITP", "Eltrombopag 25mg", "D69.3"],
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
  ["CORYOL_CONTRAINDICATED", "Coryol 6.25mg", "J45", "I50"],
  ["URSODEOXYCHOLIC_CONTRAINDICATED", "Ursodeoxycholic acid 250mg", "K81.0", "J20"],
  ["METFORMIN_CONTRAINDICATED", "Metformin 500mg", "N17", "J20"],
  ["TRIMETAZIDINE_CONTRAINDICATED", "Vastarel MR 35mg (trimetazidin)", "G20", "J20"],
  ["IVABRADINE_CONTRAINDICATED", "Ivabradin 5mg", "I21", "J20"],
  ["GLICLAZIDE_METFORMIN_CONTRAINDICATED", "Gliclazid + Metformin 80mg/500mg", "K72", "J20"],
  ["DICLOFENAC_CONTRAINDICATED", "Diclofenac 75mg", "I50", "J20"],
  ["CALCIUM_VITAMIN_D_CONTRAINDICATED", "Calci + vitamin D3", "E83.5", "J20"],
  ["ETORICOXIB_CONTRAINDICATED", "Etoricoxib 90mg", "I25", "J20"],
  ["FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", "Levofloxacin 500mg", "G40", "J20"],
  ["CODEINE_ASTHMA_CONTRAINDICATED", "Paracetamol codein 500mg", "J45", "J20"],
  ["MELANOV_RENAL_CONTRAINDICATED", "Melanov-M 500mg", "N18", "J20"],
];
describe("DRUG_CONTRA — thuốc có chống chỉ định theo ICD", () => {
  it("DRUG_CONTRA_CORYOL_CONTRAINDICATED theo Dược thư 2022: suy tim ổn định không báo; blốc nhĩ thất độ III báo, trừ khi có máy tạo nhịp", () => {
    const c = "DRUG_CONTRA_CORYOL_CONTRAINDICATED";
    expect(codes([L("Coryol 6.25mg", { icd: "I50.0" })])).not.toContain(c);
    expect(codes([L("Coryol 6.25mg", { icd: "I44.2" })])).toContain(c);
    expect(codes([L("Coryol 6.25mg", { icd: "I44.2;Z95.0" })])).not.toContain(c);
    expect(codes([L("Carvedilol 12.5mg", { icd: "R57.0" })])).toContain(c);
  });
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

describe("LAB_INTERVAL_DIALYSIS_3M/6M — ranh giới, ngoại lệ và thiếu dữ liệu", () => {
  const first = (name: string, icd?: string) => L(name, { case_ref: "A", order_date: "2026-01-01", icd });
  it("đúng đủ 90 ngày (3M) và 180 ngày (6M) thì không báo; ngắn hơn một ngày thì báo", () => {
    expect(codes([first("Định lượng Ferritin", "Z99.2"), L("Định lượng Ferritin", { case_ref: "B", order_date: addDays("2026-01-01", 89), icd: "Z99.2" })])).toContain("LAB_INTERVAL_DIALYSIS_3M");
    expect(codes([first("Định lượng Ferritin", "Z99.2"), L("Định lượng Ferritin", { case_ref: "B", order_date: addDays("2026-01-01", 90), icd: "Z99.2" })])).not.toContain("LAB_INTERVAL_DIALYSIS_3M");
    expect(codes([first("Anti HBs", "Z49"), L("Anti HBs", { case_ref: "B", order_date: addDays("2026-01-01", 179), icd: "Z49" })])).toContain("LAB_INTERVAL_DIALYSIS_6M");
  });
  it("người bệnh không chạy thận hoặc thiếu ICD → không kết luận", () => {
    expect(codes([first("Định lượng Ferritin", "D50"), L("Định lượng Ferritin", { case_ref: "B", order_date: addDays("2026-01-01", 10), icd: "D50" })])).not.toContain("LAB_INTERVAL_DIALYSIS_3M");
    expect(codes([first("Định lượng Ferritin"), L("Định lượng Ferritin", { case_ref: "B", order_date: addDays("2026-01-01", 10) })])).not.toContain("LAB_INTERVAL_DIALYSIS_3M");
  });
  it("HBsAg test nhanh (sàng lọc, khác định lượng) không bị 3M", () => {
    expect(codes([first("HBsAg test nhanh", "Z99.2"), L("HBsAg test nhanh", { case_ref: "B", order_date: addDays("2026-01-01", 10), icd: "Z99.2" })])).not.toContain("LAB_INTERVAL_DIALYSIS_3M");
  });
});

describe("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", () => {
  it("2 lần trong cùng ngày y lệnh → báo; 1 lần/ngày hoặc 2 ngày khác nhau → không", () => {
    expect(codes([L("Định lượng Procalcitonin"), L("Định lượng Procalcitonin")])).toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
    expect(codes([L("Định lượng Procalcitonin", { quantity: 2 })])).toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
    expect(codes([L("Định lượng Procalcitonin"), L("Định lượng Procalcitonin", { order_date: "2026-03-02" })])).not.toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
  });
  it("thiếu ngày y lệnh → không kết luận", () => {
    const T = (h: string, o: object = {}) => L("Định lượng Procalcitonin", { order_date: h.slice(0, 10), order_at: h, ...o });
    expect(codes([T("2026-03-01 08:00"), T("2026-03-02 07:00")])).toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY"); // 23 giờ < 24 giờ
    expect(codes([T("2026-03-01 08:00"), T("2026-03-02 09:00", { icd: "R57.2" })])).not.toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY"); // 25 giờ, sốc nhiễm trùng
    expect(run([T("2026-03-01 08:00"), T("2026-03-02 09:00", { icd: "A41.9" })]).find((f) => f.rule_code === "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY")?.risk_level).toBe("LOW"); // 25 giờ, cần đối chiếu 48 giờ
    expect(codes([T("2026-03-01 08:00"), T("2026-03-03 09:00")])).not.toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY"); // 49 giờ
    expect(codes([L("Định lượng Procalcitonin", { quantity: null }), L("Định lượng Procalcitonin", { quantity: null })])).not.toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY"); // thiếu số lượng, không mặc định 1
    expect(codes([L("Định lượng Procalcitonin", { order_date: null }), L("Định lượng Procalcitonin", { order_date: null })])).not.toContain("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
  });
});

describe("Procalcitonin: giờ thực hiện và điều kiện kết quả (VBHN 17 DM1 mục 12)", () => {
  const T = (o: object) => L("Định lượng Procalcitonin", o);
  const F = (rows: object[]) => run(rows).find((f) => f.rule_code === "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
  it("đủ giờ thực hiện → tính theo giờ thực hiện, không theo giờ y lệnh", () => {
    // y lệnh cách 30 giờ, thực hiện cách 20 giờ → vượt cả hai mức theo giờ thực hiện
    const a = T({ order_date: "2026-03-01", order_at: "2026-03-01 08:00", exec_at: "2026-03-01 10:00" });
    const b = T({ order_date: "2026-03-02", order_at: "2026-03-02 14:00", exec_at: "2026-03-02 06:00" });
    expect(JSON.stringify(F([a, b]))).toContain("giờ thực hiện");
    // y lệnh cách 20 giờ nhưng thực hiện cách 30 giờ, sốc nhiễm trùng → đạt
    const c = T({ order_date: "2026-03-01", order_at: "2026-03-01 08:00", exec_at: "2026-03-01 08:00", icd: "R57.2" });
    const d = T({ order_date: "2026-03-02", order_at: "2026-03-02 04:00", exec_at: "2026-03-02 14:00", icd: "R57.2" });
    expect(F([c, d])).toBeUndefined();
  });
  it("thiếu giờ thực hiện ở một dòng → dùng giờ y lệnh và ghi rõ", () => {
    const a = T({ order_date: "2026-03-01", order_at: "2026-03-01 08:00", exec_at: "2026-03-01 08:00" });
    const b = T({ order_date: "2026-03-02", order_at: "2026-03-02 07:00" });
    expect(JSON.stringify(F([a, b]))).toContain("giờ y lệnh");
  });
  it("chỉ có ngày (không giờ) ở hai ngày liền kề → chưa đánh giá được 24/48 giờ, không Đạt; ngày cách ≥3 ngày → đạt", () => {
    const R = new EvidenceRecorder();
    const rows = [T({ order_date: "2026-03-01" }), T({ order_date: "2026-03-02" })];
    const f = runLabDrugChecks(rows as never, R);
    const ev = R.finalize(f as never)["LAB_PROCALCITONIN_OVER_ONCE_PER_DAY"];
    expect(ev.insufficient).toBe(2); expect(ev.passed ?? 0).toBe(0);
    const R2 = new EvidenceRecorder();
    const f2 = runLabDrugChecks([T({ order_date: "2026-03-01" }), T({ order_date: "2026-03-05" })] as never, R2);
    expect(R2.finalize(f2 as never)["LAB_PROCALCITONIN_OVER_ONCE_PER_DAY"].passed).toBe(2);
  });
  it("sốc nhiễm trùng (R57.2/R65.2) và cách 25 giờ → đạt mức 24 giờ; không có mã sốc → cần đối chiếu (không coi thiếu lâm sàng là đạt)", () => {
    const a = (o: object) => T({ order_date: "2026-03-01", order_at: "2026-03-01 08:00", ...o });
    const b = (o: object) => T({ order_date: "2026-03-02", order_at: "2026-03-02 09:00", ...o });
    expect(F([a({ icd: "R65.2" }), b({ icd: "R65.2" })])).toBeUndefined();
    expect(F([a({}), b({})])).toBeDefined();
  });
  it("liên hồ sơ: hai lần ở HAI hồ sơ khác nhau của cùng người bệnh cách 20 giờ → báo; người bệnh khác → không", () => {
    const a = T({ case_ref: "A", order_date: "2026-03-01", order_at: "2026-03-01 08:00" });
    const b = T({ case_ref: "B", order_date: "2026-03-02", order_at: "2026-03-02 04:00" });
    expect(F([a, b])).toBeDefined();
    expect(F([a, { ...b, patient_code: "BN2" }])).toBeUndefined();
  });
  it("liên hồ sơ: mã sốc ở một trong hai hồ sơ → đạt mức 24 giờ khi cách 25 giờ", () => {
    const a = T({ case_ref: "A", order_date: "2026-03-01", order_at: "2026-03-01 08:00", icd: "R57.2" });
    const b = T({ case_ref: "B", order_date: "2026-03-02", order_at: "2026-03-02 09:00" });
    expect(F([a, b])).toBeUndefined();
  });
  it("kết quả: ghi nhận khi có, nói rõ chưa đánh giá được điều kiện ≤2 lần tham chiếu; không tính tiền", () => {
    const a = T({ order_date: "2026-03-01", order_at: "2026-03-01 08:00" });
    const withRes = F([a, T({ order_date: "2026-03-02", order_at: "2026-03-02 07:00", result_value: 0.4 })]);
    expect(JSON.stringify(withRes)).toContain("Kết quả ghi nhận 0.4");
    expect(JSON.stringify(withRes)).toContain("chưa đánh giá điều kiện");
    expect(withRes?.amount_at_risk ?? null).toBeNull();
    const noRes = F([a, T({ order_date: "2026-03-02", order_at: "2026-03-02 07:00" })]);
    expect(JSON.stringify(noRes)).toContain("Chưa có kết quả/giá trị tham chiếu");
  });
});

describe("VTYT_IV_CATHETER_OVER_DAYS", () => {
  const cath = (q: number, o: object = {}) => L("Kim luồn tĩnh mạch ngoại biên", { group_code: "10", quantity: q, unit_price: 20000, amount: q * 20000, ...o });
  const drug = (d: string) => L("Natri clorid 0,9% truyền", { group_code: "4", order_date: d });
  it("3 kim luồn nhưng chỉ 2 ngày có thuốc → báo, tiền = phần vượt", () => {
    const f = run([cath(3), drug("2026-03-01"), drug("2026-03-02")]).filter((x) => x.rule_code === "VTYT_IV_CATHETER_OVER_DAYS");
    expect(f).toHaveLength(1); expect(f[0].risk_level).toBe("LOW");
  });
  it("dòng ngày giường gộp nhiều ngày làm tăng cận trên; thiếu số lượng không mặc định 1; không tính tiền", () => {
    const f = run([cath(3), L("Ngày giường nội khoa", { group_code: "15", quantity: 3, order_date: "2026-03-01" })]);
    expect(f.map((x) => x.rule_code)).not.toContain("VTYT_IV_CATHETER_OVER_DAYS");
    const g = run([cath(4), L("Ngày giường nội khoa", { group_code: "15", quantity: 3, order_date: "2026-03-01" })]).find((x) => x.rule_code === "VTYT_IV_CATHETER_OVER_DAYS");
    expect(g?.amount_at_risk ?? null).toBeNull();
    expect(codes([cath(4, { quantity: null }), L("Ngày giường nội khoa", { group_code: "15", quantity: 1, order_date: "2026-03-01" })])).not.toContain("VTYT_IV_CATHETER_OVER_DAYS");
  });
  it("kim luồn ≤ số ngày có thuốc/giường → không báo; thiếu dữ liệu ngày → không kết luận", () => {
    expect(codes([cath(2), drug("2026-03-01"), drug("2026-03-02")])).not.toContain("VTYT_IV_CATHETER_OVER_DAYS");
    expect(codes([cath(2), L("Ngày giường nội khoa", { group_code: "15", order_date: "2026-03-02" }), drug("2026-03-01")])).not.toContain("VTYT_IV_CATHETER_OVER_DAYS");
    expect(codes([cath(5)])).not.toContain("VTYT_IV_CATHETER_OVER_DAYS");
  });
});

describe("DVKT hút dẫn lưu màng phổi / hút đờm ống thông kín", () => {
  const pl = (o: object = {}) => L("Hút dẫn lưu khoang màng phổi bằng máy hút áp lực âm liên tục", { unit_price: 100000, amount: 100000, ...o });
  it("màng phổi: 2 lần cùng ngày → báo (tiền = 1 lần); 1 lần/ngày → không", () => {
    const f = run([pl(), pl()]).filter((x) => x.rule_code === "DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBe(100000);
    expect(codes([pl(), pl({ order_date: "2026-03-02" })])).not.toContain("DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY");
  });
  const closed = (q = 1, o: object = {}) => L("Hút đờm qua ống nội khí quản bằng ống thông kín", { quantity: q, unit_price: 11100, amount: 11100 * q, ...o });
  const bed = (q: number) => L("Ngày giường hồi sức", { group_code: "15", quantity: q, unit_price: 500000, amount: 500000 * q });
  it("ống thông kín: có thở máy → không báo thiếu thiết bị; không có → báo", () => {
    expect(codes([closed(), L("Thở máy xâm nhập")])).not.toContain("DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE");
    expect(codes([closed()])).toContain("DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE");
  });
  it("ống thông kín: 4 ống/9 ngày giường → báo vượt (4>3), 3 ống/9 ngày → không; không có ngày giường → không kết luận", () => {
    expect(codes([closed(4), bed(9), L("Thở máy")])).toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
    expect(codes([closed(3), bed(9), L("Thở máy")])).not.toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
    expect(codes([closed(9), L("Thở máy")])).not.toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
  });
  it("ngày lẻ: 2 ngày giường vẫn cần 1 ống (làm tròn lên) → 1 ống không báo, 2 ống báo; 7 ngày → tối đa 3 ống", () => {
    expect(codes([closed(1), bed(2), L("Thở máy")])).not.toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
    expect(codes([closed(2), bed(2), L("Thở máy")])).toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
    expect(codes([closed(3), bed(7), L("Thở máy")])).not.toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
    expect(codes([closed(4), bed(7), L("Thở máy")])).toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
  });
  it("giờ vào–ra viện dài hơn ngày giường ghi → dùng số ngày lớn hơn (không báo oan); báo nếu có thì không tính tiền, thiếu số lượng không kết luận", () => {
    const withTime = (n: number) => [closed(n, { admit_at: "2026-03-01 08:00", discharge_at: "2026-03-10 08:00" }), bed(3), L("Thở máy")];
    expect(codes(withTime(3))).not.toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS"); // 9 ngày theo giờ → tối đa 3 ống
    const f = run([closed(5), bed(9), L("Thở máy")]).find((x) => x.rule_code === "DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
    expect(f?.amount_at_risk ?? null).toBeNull(); expect(f?.description).toContain("thay ống");
    expect(codes([closed(5, { quantity: null }), bed(9), L("Thở máy")])).not.toContain("DVKT_CLOSED_SUCTION_OVER_BED_DAYS");
  });
});

describe("Galantamin: dạng tiêm và dạng uống không lẫn nhau", () => {
  it("tiêm với ICD Alzheimer vẫn bị báo (G30 không thuộc chỉ định tiêm); uống với ICD liệt tủy bị báo", () => {
    expect(codes([L("Galantamin 2,5mg/ml tiêm", { icd: "G30" })])).toContain("DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE");
    expect(codes([L("Galantamin 4mg viên uống", { icd: "G82" })])).toContain("DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER");
    expect(codes([L("Galantamin 4mg viên uống", { icd: "G30" })])).not.toContain("DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE");
  });
  it("hai nhóm nhận diện đường dùng không chồng lấn; thiếu/mâu thuẫn đường dùng → không kết luận và đếm vào không đủ dữ liệu", () => {
    for (const n of ["Galantamin 2,5mg/ml tiêm", "Galantamin 5mg ống", "Galantamin 4mg viên uống", "Galantamin 8mg nang", "Galantamin 4mg viên"]) {
      const r = drugRouteOf(n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"));
      expect(r === "inj" || r === "oral").toBe(true);
    }
    const none = L("Galantamin 4mg", { icd: "G82" });
    const both = L("Galantamin tiêm hoặc uống", { icd: "G82" });
    const out = codes([none, both]);
    expect(out.filter((c) => c.includes("GALANTAMINE"))).toEqual([]);
    expect(countDrugRouteUnknown([none, both] as never)).toBe(2);
    expect(countDrugRouteUnknown([L("Galantamin 4mg viên uống")] as never)).toBe(0);
    // Dòng uống "Galantamin ống uống" không còn bị tính cả hai nhóm
    expect(codes([L("Galantamin 4mg viên uống", { icd: "G82" })]).filter((c) => c.includes("GALANTAMINE"))).toEqual(["DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER"]);
  });
  it("xét nghiệm Globulin máu không bị coi là Immune globulin", () => {
    expect(codes([L("Định lượng Globulin máu", { icd: "J20" })])).not.toContain("DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE");
  });
});

describe("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS", () => {
  const days = (n: number) => Array.from({ length: n }, (_, i) => L("Reamberin 1,5% 250ml", { order_date: addDays("2026-03-01", i), unit_price: 100000, amount: 100000 }));
  it("12 ngày → báo cần đối chiếu, KHÔNG tính tiền (căn cứ HDSD); đúng 11 ngày → không", () => {
    const f = run(days(12)).filter((x) => x.rule_code === "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
    expect(codes(days(11))).not.toContain("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS");
  });
});

describe("chuyên đề tth: BNP/Pro-BNP, CK-MB, PIVKA, Coombs, Colistin theo tháng tuổi", () => {
  it("Pro-BNP không có suy tim → báo; có suy tim → không báo", () => {
    expect(codes([L("Xét nghiệm Pro-BNP", { icd: "J20" })])).toContain("LAB_NEED_PRO_BNP_NO_HEART_FAILURE");
    expect(codes([L("Xét nghiệm Pro-BNP", { icd: "I50.0" })])).not.toContain("LAB_NEED_PRO_BNP_NO_HEART_FAILURE");
    expect(codes([L("Xét nghiệm Pro-BNP")])).not.toContain("LAB_NEED_PRO_BNP_NO_HEART_FAILURE"); // thiếu ICD → không kết luận
  });
  it("BNP chỉ đạt khi có cả suy tim và suy thận; Pro-BNP không bị tính là BNP", () => {
    expect(codes([L("Định lượng BNP", { icd: "I50" })])).toContain("LAB_NEED_BNP_NO_HEART_FAILURE_RENAL");
    expect(codes([L("Định lượng BNP", { icd: "I50;N18" })])).not.toContain("LAB_NEED_BNP_NO_HEART_FAILURE_RENAL");
    expect(codes([L("Xét nghiệm Pro-BNP", { icd: "I50" })])).not.toContain("LAB_NEED_BNP_NO_HEART_FAILURE_RENAL");
  });
  it("CK-MB, PIVKA, Coombs: bắt khi ICD không phù hợp, bỏ qua khi phù hợp", () => {
    expect(codes([L("Đo hoạt độ CK-MB", { icd: "K29" })])).toContain("LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY");
    expect(codes([L("Đo hoạt độ CK-MB", { icd: "I21" })])).not.toContain("LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY");
    expect(codes([L("Định lượng PIVKA", { icd: "K29" })])).toContain("LAB_NEED_PIVKA_NO_LIVER_TUMOR");
    expect(codes([L("Định lượng PIVKA", { icd: "C22.0" })])).not.toContain("LAB_NEED_PIVKA_NO_LIVER_TUMOR");
    expect(codes([L("Nghiệm pháp Coombs trực tiếp", { icd: "J20" })])).toContain("LAB_NEED_COOMBS_NO_HEMOLYSIS");
    expect(codes([L("Nghiệm pháp Coombs trực tiếp", { icd: "D59.1" })])).not.toContain("LAB_NEED_COOMBS_NO_HEMOLYSIS");
  });
  it("Colistin: dưới 2 tháng → báo; đúng 2 tháng trở lên hoặc thiếu ngày sinh → không báo, thiếu ngày sinh được đếm", () => {
    const col = (birth: string | null) => L("Colistin 1 MIU tiêm", { birth_date: birth, order_date: "2026-03-10" });
    expect(codes([col("2026-02-01")])).toContain("DRUG_AGE_COLISTIN_UNDER_2_MONTHS"); // ~1,3 tháng
    expect(codes([col("2026-01-01")])).not.toContain("DRUG_AGE_COLISTIN_UNDER_2_MONTHS"); // ~2,3 tháng
    expect(codes([col(null)])).not.toContain("DRUG_AGE_COLISTIN_UNDER_2_MONTHS");
    expect(countAgeUnassessable([col(null)] as never)).toBe(1);
  });
});

describe("Obikiton — điều kiện tuổi dưới 6 (Thông báo sau kỳ giám định)", () => {
  const ob = (birth: string | null, icd: string | null) => L("Obikiton 100mg", { birth_date: birth, icd, order_date: "2026-03-10" });
  const C = "DRUG_INDIC_OBIKITON_NOT_MALNUTRITION";
  it("ICD suy dinh dưỡng + dưới 6 tuổi → không báo; ICD đúng nhưng ≥ 6 tuổi → báo; ICD sai → báo; ngày sinh thiếu → chỉ xét ICD", () => {
    expect(codes([ob("2023-01-01", "E44.0")])).not.toContain(C);
    expect(codes([ob("2018-01-01", "E44.0")])).toContain(C); // 8 tuổi
    expect(codes([ob("2023-01-01", "J20")])).toContain(C);
    expect(codes([ob(null, "E44.0")])).not.toContain(C);
    expect(codes([ob("2018-01-01", null)])).not.toContain(C); // thiếu ICD → không kết luận
    const f = run([ob("2018-01-01", "E44.0")]).filter((x) => x.rule_code === C);
    expect(f.length).toBe(1); expect(f[0].amount_at_risk).toBeNull();
  });
});

describe("TT 20/2022 PL I: mở rộng chỉ định hợp lệ", () => {
  it("Immune globulin: MIS-C (M35.8) không bị báo", () => {
    expect(codes([L("Immune globulin 5g/100ml", { icd: "M35.8" })])).not.toContain("DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE");
  });
  it("Tacrolimus dùng ngoài (thuốc mỡ) không áp quy tắc đường uống/tiêm", () => {
    expect(codes([L("Tacrolimus 0,1% thuốc mỡ bôi", { icd: "J20" })])).not.toContain("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE");
    expect(codes([L("Tacrolimus 1mg", { icd: "J20" })])).toContain("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE");
  });
});

describe("TH_TP*: liều tối đa theo hướng dẫn sử dụng", () => {
  const dose = (name: string, q: number | null, days: number | null, extra: object = {}) => codes([L(name, { quantity: q, drug_days: days, ...extra } as never)]).includes("DRUG_DOSE_OVER_LABEL_MAX");
  it("Amlodipin: 30 viên 10mg/30 ngày = 10 mg/ngày OK; 60 viên/30 ngày = 20 mg/ngày báo", () => {
    expect(dose("Amlodipin 10mg", 30, 30)).toBe(false);
    expect(dose("Amlodipin 10mg", 60, 30)).toBe(true);
  });
  it("thiếu số ngày hoặc số lượng, hoặc thuốc phối hợp → không kết luận", () => {
    expect(dose("Amlodipin 10mg", 60, null)).toBe(false);
    expect(dose("Amlodipin 10mg", null, 30)).toBe(false);
    expect(dose("Amlodipin 5mg + Valsartan 80mg", 90, 30)).toBe(false);
  });
  it("Meloxicam 15mg và Saxagliptin 5mg: ngưỡng theo ngày", () => {
    expect(dose("Meloxicam 15mg", 60, 30)).toBe(true); expect(dose("Meloxicam 7,5mg", 60, 30)).toBe(false);
    expect(dose("Saxagliptin 5mg", 60, 30)).toBe(true); expect(dose("Saxagliptin 5mg", 30, 30)).toBe(false);
  });
  it("Azithromycin: tổng > 1.500 mg trong ca báo mức LOW, không quy tiền", () => {
    const f = runLabDrugChecks([L("Azithromycin 500mg", { quantity: 4 } as never)] as never).find((x) => x.rule_code === "DRUG_DOSE_OVER_LABEL_MAX");
    expect(f?.risk_level).toBe("LOW"); expect(f?.amount_at_risk ?? null).toBeNull();
    expect(codes([L("Azithromycin 500mg", { quantity: 3 } as never)])).not.toContain("DRUG_DOSE_OVER_LABEL_MAX");
  });
});

describe("DRUG_PAY_RATIO_OVER_CAP — tỷ lệ thanh toán thuốc theo TT 20/2022/TT-BYT", () => {
  const D = (name: string, ratio: number | null, extra: object = {}) => L(name, { group_code: "4", pay_ratio: ratio, ...extra });
  it("albumin 70%: 100% bị bắt, 70% hợp lệ, thiếu tỷ lệ → không kết luận, không có số tiền", () => {
    const f = run([D("Albumin 20% 50ml (Albutein)", 100)]).filter((x) => x.rule_code === "DRUG_PAY_RATIO_OVER_CAP");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
    expect(codes([D("Albumin 20% 50ml (Albutein)", 70)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(codes([D("Albumin 20% 50ml (Albutein)", null)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
  it("đạm 3 ngăn và glutathion: tối đa 50%", () => {
    expect(codes([D("SmofKabiven 1477ml", 100)])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(codes([D("SmofKabiven 1477ml", 50)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(codes([D("Glutathion 600mg", 80)])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(codes([D("Glutathion 600mg", 50)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
  it("xét nghiệm Albumin (không phải thuốc) không bị bắt", () => {
    expect(codes([L("Định lượng Albumin", { group_code: "1", pay_ratio: 100 })])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
});
