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
];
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
