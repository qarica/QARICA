import { describe, expect, it } from "vitest";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { DRUG_CONTRA_ICD_SUPPLEMENT } from "./bhyt-drug-safety-supplement";
import { isKnownIcdCategory } from "./bhyt-icd10-categories";
import { DRUG_CONTRA_ICD } from "./bhyt-drug-safety-data";

let n = 0;
const L = (name: string, icd: string | null) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd, item_code: `T${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-01-02", admit_date: "2026-01-01", birth_date: "1980-01-01" });
const hits = (name: string, icd: string | null) => runLabDrugChecks([L(name, icd)] as never).filter((f) => f.rule_code === "DRUG_SAFETY_ICD");

describe("bổ sung chống chỉ định thuốc–ICD (danh mục khoa Dược 2024)", () => {
  it("mã ICD đúng định dạng, thuộc nhóm ICD-10 có thật, không trùng dòng nền", () => {
    for (const c of DRUG_CONTRA_ICD_SUPPLEMENT) {
      expect(c.drugs.length).toBeGreaterThan(0);
      for (const x of c.icd) { expect(x).toMatch(/^[A-TV-Z]\d{2}(\.\d{1,2})?$/); expect(isKnownIcdCategory(x), x).toBe(true); }
    }
    const base = new Set(DRUG_CONTRA_ICD.map((c) => c.drugs.map((d) => d.join("+")).join("|") + "#" + c.icd.join(",")));
    for (const c of DRUG_CONTRA_ICD_SUPPLEMENT) expect(base.has(c.drugs.map((d) => d.join("+")).join("|") + "#" + c.icd.join(","))).toBe(false);
  });
  it("vi phạm: morphin + COPD (J44), amikacin + nhược cơ (G70.0), ketorolac + loét dạ dày (K25), isosorbid-5-mononitrat + sốc (R57)", () => {
    expect(hits("Morphin sulfat 10mg/ml tiêm", "J44").length).toBe(1);
    expect(hits("Amikacin 500mg tiêm", "G70.0").length).toBe(1);
    expect(hits("Ketorolac tromethamin 30mg tiêm", "K25").length).toBe(1);
    expect(hits("Isosorbid-5-mononitrat 60mg viên", "R57.0").length).toBe(1);
  });
  it("hợp lệ: ICD không thuộc danh sách chống chỉ định → không báo", () => {
    expect(hits("Morphin sulfat 10mg/ml tiêm", "C80").length).toBe(0);
    expect(hits("Amikacin 500mg tiêm", "J18").length).toBe(0);
  });
  it("thiếu dữ liệu: ca không có ICD → không kết luận vi phạm", () => {
    expect(hits("Morphin sulfat 10mg/ml tiêm", null).length).toBe(0);
  });
  it("ngoại lệ: thuốc khác tên không bị bắt nhầm (ví dụ thuốc chứa 'atropin' trong tên khác)", () => {
    expect(hits("Paracetamol 500mg viên", "J44").length).toBe(0);
  });
});

describe("trimetazidin (Vastarel)", () => {
  const codes = (name: string, icd: string | null) => runLabDrugChecks([L(name, icd)] as never).map((f) => f.rule_code);
  it("sai chỉ định / chống chỉ định / hợp lệ / thiếu ICD", () => {
    expect(codes("Vastarel MR 35mg (trimetazidin)", "J20")).toContain("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA");
    expect(codes("Vastarel MR 35mg (trimetazidin)", "I25")).not.toContain("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA");
    expect(codes("Trimetazidin 35mg", "G20")).toContain("DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED");
    expect(codes("Trimetazidin 35mg", null)).not.toContain("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA");
  });
});
