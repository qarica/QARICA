import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import type { ReviewLine } from "./bhyt-review-engine";

// DVKT có điều kiện (TT 35/2016, TT 39/2024): điều kiện thanh toán là bệnh/chỉ định cụ thể. Các quy tắc này chỉ đối chiếu ICD của ca
// (ánh xạ ICD suy từ tên bệnh trong văn bản, chưa DATA_VERIFIED trên file thật): không tính tiền, thiếu ICD → không kết luận.
let n = 0;
const L = (name: string, o: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref: "LK1", patient_code: "BN1", department: "K", icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100000, amount: 100000, order_date: "2026-03-01", ...o } as ReviewLine);
const run = (lines: ReviewLine[]) => { const R = new EvidenceRecorder(); const f = runDvktChecks(lines, R); return { f, ev: R.finalize(f as never) }; };

const NEED: [string, string, string][] = [
  ["LAB_NEED_TEE_NO_CARDIAC_INDICATION", "Siêu âm tim qua thực quản", "Q21.1"],
  ["LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX", "Đo biến đổi thể tích toàn thân - Body Plethysmography", "J44.9"],
  ["LAB_NEED_HYPOTHERMIA_THERAPEUTIC", "Hạ thân nhiệt chỉ huy", "I46.9"],
  ["LAB_NEED_BLADDER_PRESSURE_NEURO", "Đo áp lực bàng quang bằng cột thước nước", "S14.1"],
  ["LAB_NEED_SPASTICITY_BOTULINUM_PHENOL", "Tiêm Botulinum toxine vào điểm vận động để điều trị co cứng cơ", "I69.3"],
  ["LAB_NEED_CARDIAC_MRI_MYOCARDIUM", "Chụp cộng hưởng từ bệnh lý cơ tim có tiêm thuốc tương phản", "I40.9"],
  ["LAB_NEED_CARDIAC_MRI_CONGENITAL", "Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh", "Q21.0"],
  ["LAB_NEED_CORONARY_MRI", "Chụp cộng hưởng từ động mạch vành", "M30.3"],
  ["LAB_NEED_THALASSEMIA_GENE_TEST", "Phát hiện gen bệnh Thalassemia bằng kỹ thuật PCR-RFLP", "D56.1"],
  ["LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER", "Định lượng yếu tố XIII", "D68.2"],
  ["LAB_NEED_HER2_GENE_NO_CANCER", "Xét nghiệm đột biến gen Her 2", "C50.9"],
  ["LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX", "Xét nghiệm và chẩn đoán hóa mô miễn dịch tủy xương cho một dấu ấn (Marker) trên máy nhuộm tự động", "C91.0"],
  ["LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX", "Điện di miễn dịch huyết thanh", "C90.0"],
  ["LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING", "Lọc máu hấp phụ bằng quả lọc resin", "T60.0"],
  ["LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX", "Tập mạnh cơ đáy chậu (cơ sàn chậu, Pelvis floor)", "N81.1"],
  ["LAB_NEED_PICCO_NO_SHOCK", "Thăm dò huyết động theo phương pháp PiCCO", "R57.1"],
  ["LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX", "Điều trị bơm tắc mạch trực tiếp qua da số hóa xóa nền", "Q27.3"],
  ["LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX", "Chụp động mạch vành", "I21.0"],
  ["LAB_NEED_CORONARY_CT_NO_DX", "Chụp cắt lớp vi tính động mạch vành", "I25.1"],
  ["LAB_NEED_RF_ABLATION_NO_ARRHYTHMIA", "Điều trị rối loạn nhịp tim phức tạp bằng sóng cao tần", "I47.1"],
  ["LAB_NEED_VIDEO_EEG_NO_EPILEPSY", "Điện não đồ video", "G40.9"],
  ["LAB_NEED_DSA_EPISTAXIS_NO_DX", "Chụp và nút mạch điều trị chảy máu mũi số hóa xóa nền", "R04.0"],
  ["LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS", "Đặt nội khí quản 2 nòng", "R04.2"],
  ["LAB_NEED_BURN_BATH_NO_BURN_DX", "Tắm điều trị bệnh nhân trong hồi sức, cấp cứu bỏng", "T31.3"],
  ["LAB_NEED_BOTULINUM_BLADDER_NO_DX", "Tiêm Botulinum toxine vào cơ thành bàng quang để điều trị bàng quang tăng hoạt động", "N31.9"],
  ["LAB_NEED_HYPERBARIC_OXYGEN_NO_WOUND", "Sử dụng oxy cao áp điều trị vết thương mạn tính", "L97"],
  ["LAB_NEED_SWALLOW_TRAINING_NO_DX", "Tập nuốt", "I63.9"],
  ["LAB_NEED_VORTEX_BATH_NO_SUDECK", "Điều trị bằng bồn xoáy hoặc bể sục", "M89.0"],
  ["LAB_NEED_RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX", "Vận động trị liệu hô hấp", "J44.9"],
];
describe("PiCCO: chỉ mã sốc mới là chỉ báo (không đồng nhất nhiễm khuẩn huyết/SIRS với sốc)", () => {
  const name = "Thăm dò huyết động theo phương pháp PiCCO";
  const f = (icd: string) => run([L(name, { icd })]).f.filter((x) => x.rule_code === "LAB_NEED_PICCO_NO_SHOCK");
  it("R57.2/R65.2/T78.2 → không báo; A41.9 và R65.1 → cần đối chiếu", () => {
    for (const ok of ["R57.2", "R65.2", "T78.2"]) expect(f(ok)).toHaveLength(0);
    for (const bad of ["A41.9", "R65.1"]) expect(f(bad).length).toBeGreaterThan(0);
  });
});

describe("DVKT có điều kiện chỉ định theo ICD (LAB_NEED_*)", () => {
  for (const [id, name, okIcd] of NEED) {
    const code = id;
    it(`${code}: ICD phù hợp → không báo; ICD khác → báo, tiền null; thiếu ICD → không kết luận`, () => {
      expect(run([L(name, { icd: okIcd })]).f.filter((x) => x.rule_code === code)).toHaveLength(0);
      const bad = run([L(name, { icd: "J20" })]).f.filter((x) => x.rule_code === code);
      expect(bad.length).toBeGreaterThan(0);
      for (const f of bad) { expect(f.amount_at_risk).toBeNull(); expect(f.risk_level).toBe("LOW"); }
      expect(run([L(name)]).f.filter((x) => x.rule_code === code)).toHaveLength(0);
    });
  }
  it("dịch vụ khác tên không bị bắt nhầm (CHT sọ não không thuộc quy tắc CHT tim)", () => {
    const f = run([L("Chụp cộng hưởng từ sọ não", { icd: "J20" })]).f.map((x) => x.rule_code);
    expect(f.filter((c) => c.startsWith("LAB_NEED_CARDIAC_MRI") || c === "LAB_NEED_CORONARY_MRI")).toEqual([]);
  });
});

describe("DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY", () => {
  const code = "DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY";
  it("châm tê cùng phẫu thuật cùng ngày → báo; châm tê khác ngày hoặc không có phẫu thuật → không", () => {
    const surg = L("Phẫu thuật cắt túi mật", { amount: 5000000 });
    const tê = L("Châm tê phẫu thuật", { amount: 80000 });
    expect(run([surg, tê]).f.filter((x) => x.rule_code === code)).toHaveLength(1);
    expect(run([surg, L("Châm tê phẫu thuật", { order_date: "2026-03-05" })]).f.filter((x) => x.rule_code === code)).toHaveLength(0);
    expect(run([L("Châm tê phẫu thuật")]).f.filter((x) => x.rule_code === code)).toHaveLength(0);
  });
});

describe("siêu âm tim qua thực quản — ngoại lệ dịch vụ tim mạch đi kèm", () => {
  it("ICD không phù hợp nhưng ca có phẫu thuật tim cùng đợt → không báo (điều kiện 'phẫu thuật hoặc can thiệp tim mạch')", () => {
    const code = "LAB_NEED_TEE_NO_CARDIAC_INDICATION";
    const f = run([L("Siêu âm tim qua thực quản", { icd: "J20" }), L("Phẫu thuật thay van tim", { icd: "J20" })]).f.filter((x) => x.rule_code === code);
    expect(f).toHaveLength(0);
  });
});

describe("LAB_NEED_EGD_WITH_HEART_FAILURE — QĐ 3805/QĐ-BYT (chống chỉ định suy tim)", () => {
  const code = "LAB_NEED_EGD_WITH_HEART_FAILURE", name = "Nội soi thực quản - dạ dày - tá tràng ống mềm không sinh thiết";
  const hit = (icd: string | null) => run([L(name, { icd })]).f.filter((x) => x.rule_code === code);
  it("suy tim → báo (LOW, tiền null); không suy tim → không; xuất huyết tiêu hóa kèm suy tim → không (ngoại lệ cấp cứu, cần hội chẩn); thiếu ICD → không kết luận", () => {
    const f = hit("I50.0"); expect(f.length).toBeGreaterThan(0);
    for (const x of f) { expect(x.amount_at_risk).toBeNull(); expect(x.risk_level).toBe("LOW"); }
    expect(hit("K29.7")).toHaveLength(0);
    expect(hit("I50.0;K92.2")).toHaveLength(0);
    expect(hit(null)).toHaveLength(0);
  });
});

describe("LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS — đủ ba nhánh chỉ định theo VBHN 17 Danh mục 2 mục 10", () => {
  const code = "LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS", tube = "Đặt nội khí quản 2 nòng";
  const hit = (lines: ReturnType<typeof L>[]) => run(lines).f.filter((x) => x.rule_code === code);
  it("ho máu → không báo; phẫu thuật lồng ngực / rửa phổi toàn bộ / nội soi màng phổi cùng ca → không báo (trước đây báo nhầm); chỉ ICD không liên quan → báo", () => {
    expect(hit([L(tube, { icd: "R04.2" })])).toHaveLength(0);
    expect(hit([L(tube, { icd: "J90" }), L("Phẫu thuật cắt thùy phổi", { icd: "J90" })])).toHaveLength(0);
    expect(hit([L(tube, { icd: "J84" }), L("Rửa phổi toàn bộ", { icd: "J84" })])).toHaveLength(0);
    expect(hit([L(tube, { icd: "J90" }), L("Nội soi màng phổi", { icd: "J90" })])).toHaveLength(0);
    expect(hit([L(tube, { icd: "J20" })]).length).toBeGreaterThan(0);
    expect(hit([L(tube)])).toHaveLength(0); // thiếu ICD → không kết luận
  });
});

describe("LAB_NEED_VIDEO_EEG_NO_EPILEPSY — nhánh nghi động kinh do mất ý thức", () => {
  it("R55 (mất ý thức) được coi là có chỉ định; ICD không liên quan vẫn bị cảnh báo; thiếu ICD không kết luận", () => {
    expect(run([L("Điện não đồ video", { icd: "R55" })]).f.map((x) => x.rule_code)).not.toContain("LAB_NEED_VIDEO_EEG_NO_EPILEPSY");
    expect(run([L("Điện não đồ video", { icd: "J18.9" })]).f.map((x) => x.rule_code)).toContain("LAB_NEED_VIDEO_EEG_NO_EPILEPSY");
    expect(run([L("Điện não đồ video", { icd: null })]).f.map((x) => x.rule_code)).not.toContain("LAB_NEED_VIDEO_EEG_NO_EPILEPSY");
  });
});

describe("LAB_NEED_BURN_BATH_NO_BURN_DX — diện tích bỏng (VBHN 17 Danh mục 2: trẻ em ≥10%, người lớn ≥20%)", () => {
  const codes = (icd: string, extra: Partial<ReviewLine> = {}) => run([L("Tắm điều trị bệnh nhân trong hồi sức, cấp cứu bỏng", { icd, ...extra })]).f.map((x) => x.rule_code);
  it("T31.0 (<10%) → cảnh báo cho mọi tuổi", () => { expect(codes("T30.0;T31.0")).toContain("LAB_NEED_BURN_BATH_NO_BURN_DX"); });
  it("T31.3 (30–39%) → hợp lệ", () => { expect(codes("T30.0;T31.3")).not.toContain("LAB_NEED_BURN_BATH_NO_BURN_DX"); });
  it("T31.1 (10–19%): người lớn ≥18 bị cảnh báo; trẻ em hoặc chưa biết tuổi thì không kết luận", () => {
    expect(codes("T30.0;T31.1", { age_years: 40 })).toContain("LAB_NEED_BURN_BATH_NO_BURN_DX");
    expect(codes("T30.0;T31.1", { age_years: 5 })).not.toContain("LAB_NEED_BURN_BATH_NO_BURN_DX");
    expect(codes("T30.0;T31.1")).not.toContain("LAB_NEED_BURN_BATH_NO_BURN_DX");
  });
  it("bỏng không có mã diện tích → không đủ dữ liệu để loại; không có ICD bỏng → cảnh báo", () => {
    expect(codes("T30.0")).not.toContain("LAB_NEED_BURN_BATH_NO_BURN_DX");
    expect(codes("J18.9")).toContain("LAB_NEED_BURN_BATH_NO_BURN_DX");
  });
});

describe("DVKT có điều kiện đợt 3 (VBHN 17 Danh mục 2: HLA, CD25, Clostridium, colony forming)", () => {
  const rc = (lines: ReviewLine[]) => run(lines).f.map((x) => x.rule_code);
  it("HLA: có dịch vụ ghép hoặc ICD Z94 → không báo; không có → báo (không tiền)", () => {
    expect(rc([L("Định type HLA cho 1 locus bằng kỹ thuật PCR-SSO", { icd: "C92.0" })])).toContain("LAB_NEED_HLA_TYPING_NO_TRANSPLANT");
    expect(rc([L("Định type HLA cho 1 locus bằng kỹ thuật PCR-SSO", { icd: "C92.0" }), L("Ghép tế bào gốc tạo máu đồng loài")])).not.toContain("LAB_NEED_HLA_TYPING_NO_TRANSPLANT");
    expect(rc([L("Định type HLA độ phân giải cao", { icd: "Z52.3" })])).not.toContain("LAB_NEED_HLA_TYPING_NO_TRANSPLANT");
  });
  it("CD25: D76.1 hợp lệ; ICD khác bị báo; thiếu ICD không kết luận", () => {
    expect(rc([L("Định lượng CD25 (IL-2R) hòa tan trong huyết thanh bằng kỹ thuật ELISA", { icd: "D76.1" })])).not.toContain("LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT");
    expect(rc([L("Định lượng CD25 (IL-2R) hòa tan trong huyết thanh bằng kỹ thuật ELISA", { icd: "J18.9" })])).toContain("LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT");
    expect(rc([L("Định lượng CD25 (IL-2R) hòa tan trong huyết thanh bằng kỹ thuật ELISA", { icd: null })])).not.toContain("LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT");
  });
  it("Clostridium difficile: tiêu chảy (A04.7) hợp lệ; ICD khác bị báo", () => {
    expect(rc([L("Clostridium difficile miễn dịch tự động", { icd: "A04.7" })])).not.toContain("LAB_NEED_C_DIFFICILE_NO_DIARRHEA");
    expect(rc([L("Clostridium difficile miễn dịch tự động", { icd: "I10" })])).toContain("LAB_NEED_C_DIFFICILE_NO_DIARRHEA");
  });
  it("Nuôi cấy cụm tế bào gốc: D61/C92.1 hợp lệ; ICD khác bị báo", () => {
    expect(rc([L("Nuôi cấy cụm tế bào gốc (colony forming culture)", { icd: "D61.9" })])).not.toContain("LAB_NEED_COLONY_CULTURE_NO_DX");
    expect(rc([L("Nuôi cấy cụm tế bào gốc (colony forming culture)", { icd: "J18.9" })])).toContain("LAB_NEED_COLONY_CULTURE_NO_DX");
  });
});

describe("VTYT van tim có điều kiện (VBHN 14 Phụ lục 01 STT 141–142)", () => {
  const rc = (lines: ReviewLine[]) => run(lines).f.map((x) => x.rule_code);
  it("ống van ĐMC: ICD I35/I71 hợp lệ; ICD khác báo; thiếu ICD không kết luận", () => {
    expect(rc([L("Ống van động mạch chủ cơ học các cỡ", { icd: "I35.0" })])).not.toContain("LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX");
    expect(rc([L("Ống van động mạch chủ cơ học các cỡ", { icd: "J18.9" })])).toContain("LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX");
    expect(rc([L("Ống van động mạch chủ cơ học các cỡ", { icd: null })])).not.toContain("LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX");
  });
  it("ống van ĐM phổi: Fallot Q21.3 hợp lệ; ICD khác báo", () => {
    expect(rc([L("Ống van động mạch phổi sinh học các cỡ", { icd: "Q21.3" })])).not.toContain("LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX");
    expect(rc([L("Ống van động mạch phổi sinh học các cỡ", { icd: "J18.9" })])).toContain("LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX");
  });
});

describe("Tỷ lệ thanh toán thuốc theo VBHN 15 (ảnh trang gốc) và sorafenib ung thư thận", () => {
  const drug = (name: string, ratio: number, icd: string | null) =>
    L(name, { icd, group_code: "4", pay_ratio: ratio } as never);
  const hit = (ls: ReviewLine[]) => run(ls).f.map((x) => x.rule_code);
  it("sorafenib ung thư thận C64 không bị báo ngoài chỉ định; tỷ lệ 50% > 30% bị báo", () => {
    expect(hit([drug("Sorafenib 200mg", 30, "C64")])).not.toContain("DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID");
    expect(hit([drug("Sorafenib 200mg", 30, "C64")])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Sorafenib 200mg", 50, "C64")])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Sorafenib 200mg", 50, "C22.0")])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Sorafenib 200mg", 100, "C22.0")])).toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
  it("imatinib 80%, gefitinib 50%, trastuzumab dạ dày 50%, everolimus ngoài ung thư 100%", () => {
    expect(hit([drug("Imatinib 400mg", 100, "C92.1")])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Imatinib 400mg", 80, "C92.1")])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Gefitinib 250mg", 50, "C34.9")])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Trastuzumab 440mg", 60, "C16.9")])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Trastuzumab 440mg", 60, "C50.9")])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Everolimus 10mg", 100, "T86.1")])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([drug("Everolimus 10mg", 100, "C64")])).toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
  it("thiếu tỷ lệ thanh toán → thiếu dữ liệu, không kết luận", () => {
    expect(hit([L("Gefitinib 250mg", { icd: "C34.9", group_code: "4" } as never)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
});

describe("Thuốc có điều kiện riêng theo VBHN 15 (ảnh trang gốc)", () => {
  const d = (name: string, icd: string | null) => L(name, { icd, group_code: "4" } as never);
  const hit = (ls: ReviewLine[]) => run(ls).f.map((x) => x.rule_code);
  it("apixaban chỉ thanh toán trong COVID-19: U07.1 không báo; I48 báo; thiếu ICD không kết luận", () => {
    expect(hit([d("Apixaban 5mg", "U07.1")])).not.toContain("DRUG_INDIC_APIXABAN_NOT_COVID");
    expect(hit([d("Apixaban 5mg", "I48")])).toContain("DRUG_INDIC_APIXABAN_NOT_COVID");
    expect(hit([d("Apixaban 5mg", null)])).not.toContain("DRUG_INDIC_APIXABAN_NOT_COVID");
  });
  it("eltrombopag D69.3 hợp lệ, D50 báo; imatinib C92.1 hợp lệ, J18 báo", () => {
    expect(hit([d("Eltrombopag 25mg", "D69.3")])).not.toContain("DRUG_INDIC_ELTROMBOPAG_NOT_ITP");
    expect(hit([d("Eltrombopag 25mg", "D50.9")])).toContain("DRUG_INDIC_ELTROMBOPAG_NOT_ITP");
    expect(hit([d("Imatinib 400mg", "C92.1")])).not.toContain("DRUG_INDIC_IMATINIB_NOT_CML_GIST");
    expect(hit([d("Imatinib 400mg", "J18.9")])).toContain("DRUG_INDIC_IMATINIB_NOT_CML_GIST");
  });
  it("dapagliflozin thanh toán 70%: 100% bị báo, 70% không", () => {
    expect(hit([L("Dapagliflozin 10mg", { icd: "E11.9", group_code: "4", pay_ratio: 100 } as never)])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([L("Dapagliflozin 10mg", { icd: "E11.9", group_code: "4", pay_ratio: 70 } as never)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
});

describe("Methylphenidat và nhóm peptid thần kinh (VBHN 15 STT 933, 940–943)", () => {
  const hit = (ls: ReviewLine[]) => run(ls).f.map((x) => x.rule_code);
  it("methylphenidat: 10 tuổi không báo, 20 tuổi báo, thiếu tuổi không kết luận", () => {
    expect(hit([L("Methylphenidat 10mg", { age_years: 10 } as never)])).not.toContain("DRUG_AGE_MAX_METHYLPHENIDATE");
    expect(hit([L("Methylphenidat 10mg", { age_years: 20 } as never)])).toContain("DRUG_AGE_MAX_METHYLPHENIDATE");
    expect(hit([L("Methylphenidat 10mg", {})])).not.toContain("DRUG_AGE_MAX_METHYLPHENIDATE");
  });
  it("cerebrolysin thanh toán 50%: 100% bị báo", () => {
    expect(hit([L("Cerebrolysin 10ml", { icd: "I63.9", group_code: "4", pay_ratio: 100 } as never)])).toContain("DRUG_PAY_RATIO_OVER_CAP");
    expect(hit([L("Cerebrolysin 10ml", { icd: "I63.9", group_code: "4", pay_ratio: 50 } as never)])).not.toContain("DRUG_PAY_RATIO_OVER_CAP");
  });
});

describe("DVKT có điều kiện tiên quyết trong cùng ca (VBHN 17 Danh mục 2)", () => {
  const rc = (lines: ReviewLine[]) => run(lines).f.map((x) => x.rule_code);
  it("CHT gan chất tương phản đặc hiệu mô: có CHT gan thường → không báo; không có → báo", () => {
    const sp = "Chụp cộng hưởng từ gan với chất tương phản đặc hiệu mô (Primovist)";
    expect(rc([L(sp), L("Chụp cộng hưởng từ gan có tiêm thuốc tương phản")])).not.toContain("LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI");
    expect(rc([L(sp)])).toContain("LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI");
  });
  it("định danh kháng thể bất thường: có sàng lọc → không báo; không có → báo", () => {
    expect(rc([L("Định danh kháng thể bất thường (kỹ thuật Scangel)"), L("Sàng lọc kháng thể bất thường")])).not.toContain("LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING");
    expect(rc([L("Định danh kháng thể bất thường (kỹ thuật Scangel)")])).toContain("LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING");
  });
});
