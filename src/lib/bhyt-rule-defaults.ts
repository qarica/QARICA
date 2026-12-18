import type { RuleSetting } from "./bhyt-rule-catalog";

// Bộ quy tắc v2.1 (kỳ 2027): trong 70 quy tắc ở sheet "Quy tắc lược bỏ - Tắt" của file bo-quy-tac-bhyt-hoan-thien-2026-v2.xlsx,
// 37 quy tắc "thuần HDSD" (chỉ dựa trên hướng dẫn sử dụng thuốc, không phải điều kiện thanh toán BHYT) được GIỮ trong mã nhưng TẮT mặc định;
// 33 quy tắc còn lại đã xoá khỏi mã. Người quản lý vẫn bật lại 37 quy tắc này ở bảng quy tắc (dòng cấu hình enabled=true thắng mặc định).
// Bộ chuyên đề v4 (18/12/2026, đối soát 27 chuyên đề BV vừa bị xuất toán): BẬT lại mặc định 7 quy tắc — Diclofenac (TH97), Silymarin (TH65/TH_TP20),
// Dapagliflozin (TH_TP05), Gabapentin/Pregabalin (TH_TP08), liều tối đa theo HDSD (TH_TP03 Azithromycin), thuốc–ICD (Ozanier, Hoastex-S) và thuốc–tuổi (Ozanier).
// Còn 30 quy tắc tắt mặc định.
export const RULES_OFF_BY_DEFAULT: ReadonlySet<string> = new Set([
  "DRUG_AGE_COLISTIN_UNDER_2_MONTHS",
  "DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED",
  "DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED",
  "DRUG_CONTRA_CORYOL_CONTRAINDICATED",
  "DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED",
  "DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED",
  "DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED",
  "DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED",
  "DRUG_CONTRA_IVABRADINE_CONTRAINDICATED",
  "DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED",
  "DRUG_CONTRA_METFORMIN_CONTRAINDICATED",
  "DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED",
  "DRUG_CONTRA_TIOGA_CONTRAINDICATED",
  "DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED",
  "DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED",
  "DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY",
  "DRUG_INDIC_ALFUZOSIN_NOT_BPH",
  "DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY",
  "DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION",
  "DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX",
  "DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION",
  "DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL",
  "DRUG_INDIC_GALANMER_NOT_B12_ANEMIA",
  "DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS",
  "DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE",
  "DRUG_INDIC_OBIKITON_NOT_MALNUTRITION",
  "DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH",
  "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS",
  "DRUG_P0_SOURCE_REVIEW",
  "REF_LAB_METFORMIN_LOW_EGFR",
]);

export const DEFAULT_OFF_NOTE = "Tắt mặc định theo bộ quy tắc v2.1 (kỳ 2027).";

/** Quy tắc này mặc định bật hay tắt khi tổ chức chưa cấu hình. */
export const defaultEnabled = (code: string): boolean => !RULES_OFF_BY_DEFAULT.has(code);

/** Thêm dòng cấu hình "tắt mặc định" cho quy tắc lược bỏ mà tổ chức chưa cấu hình; dòng tổ chức đã lưu luôn được giữ nguyên. */
export function withDefaultSettings<T extends { rule_code: string; enabled: boolean }>(rows: T[] | null | undefined): (T | (RuleSetting & { is_default: true }))[] {
  const list = rows ?? [];
  const have = new Set(list.map((r) => r.rule_code));
  const extra = [...RULES_OFF_BY_DEFAULT].filter((c) => !have.has(c)).sort().map((rule_code) => ({ rule_code, enabled: false, risk_override: null, note: DEFAULT_OFF_NOTE, is_default: true as const }));
  return [...list, ...extra];
}
