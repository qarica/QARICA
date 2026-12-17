// Mức bảo đảm của từng quy tắc: phân biệt kiểm tra DỮ LIỆU TẤT ĐỊNH (định dạng, thứ tự thời gian, đối chiếu danh mục do tổ chức nạp)
// với quy tắc DỰA TRÊN VĂN BẢN/CHUYÊN MÔN chưa được người có thẩm quyền của tổ chức xác minh trong QARICA.
// Quy tắc chưa xác minh luôn là "cần đối chiếu hồ sơ", KHÔNG được dùng làm căn cứ kết luận xuất toán chắc chắn.
// Đây là cờ mặc định của bộ khung (dùng chung cho mọi tổ chức); xác minh pháp lý từng văn bản vẫn phải do người có thẩm quyền thực hiện.
export type RuleVerification = "DETERMINISTIC" | "NEEDS_VERIFICATION";
export type RuleOutcome = "FAIL" | "REVIEW_REQUIRED";
export type RuleAssurance = { verification: RuleVerification; outcome: RuleOutcome; note: string };

/** Kiểm tra tính nhất quán nội tại của dữ liệu (không cần diễn giải văn bản thanh toán). */
const DETERMINISTIC = new Set([
  "XML_BED_CODE_FORMAT", "XML_ICD_MAIN_MULTIPLE", "XML_ICD_SECONDARY_OVER_12", "XML_FIELD_TOO_LONG", "XML_ICD_SEPARATOR", "XML_ICD_OTHER_OVERLAP", "XML_HUYEN_NOT_NULL",
  "XML_TOTAL_BALANCE", "XML_PP_DIEU_TRI_BLANK", "XML_TRANSFER_IN_INCOMPLETE", "XML_TRANSFER_OUT_MISMATCH",
  "DQ_RESULT_BEFORE_ORDER", "DQ_ADMIT_AFTER_DISCHARGE", "DQ_INVALID_GENDER", "DQ_ORDER_OUTSIDE_STAY", "DQ_CLS_NO_RESULT_DATE",
  "DUPLICATE_ITEM",
]);

/**
 * Loại căn cứ của quy tắc thuốc — KHÔNG được trộn: chống chỉ định/an toàn (HDSD, Dược thư, QĐ 5948) và khuyến cáo liều/khoảng cách (HDSD) KHÔNG phải điều kiện thanh toán BHYT;
 * chỉ điều kiện thanh toán trong danh mục thuốc (TT 30/2018, TT 20/2022 — VBHN 15) mới là căn cứ thanh toán, và chỉ khi điều khoản đã được đối chiếu bản chính.
 */
export type RuleBasisKind = "CONTRAINDICATION_SAFETY" | "DOSING_GUIDANCE" | "PAYMENT_CONDITION";
export function ruleBasisKind(code: string): RuleBasisKind | null {
  if (/^(DRUG_CONTRA_|DRUG_SAFETY_|DRUG_AGE_)/.test(code)) return "CONTRAINDICATION_SAFETY";
  if (/^DRUG_DOSE_|^DRUG_MEGLUMIN|^LAB_INTERVAL_(PALONOSETRON_7D|RANIBIZUMAB_28D)$|^DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE$/.test(code)) return "DOSING_GUIDANCE";
  if (/^(DRUG_INDIC_|DRUG_PAY_RATIO_OVER_CAP|REF_DRUG_GRADE_CONDITION|REF_GRADE_ZOLEDRONIC|REF_DRUG_WRONG_GRADE)/.test(code)) return "PAYMENT_CONDITION";
  return null;
}
const BASIS_NOTE: Record<RuleBasisKind, string> = {
  CONTRAINDICATION_SAFETY: "Chống chỉ định/an toàn theo HDSD, Dược thư hoặc danh mục tương tác: cảnh báo an toàn người bệnh, KHÔNG phải điều kiện thanh toán BHYT; không dùng để xuất toán.",
  DOSING_GUIDANCE: "Khuyến cáo liều/khoảng cách theo hướng dẫn sử dụng: KHÔNG phải điều kiện thanh toán BHYT; chỉ cần đối chiếu hồ sơ, không tính tiền.",
  PAYMENT_CONDITION: "Điều kiện thanh toán trong danh mục thuốc (chỉ có giá trị khi điều khoản đã được đối chiếu bản chính; chưa đối chiếu thì chỉ là cảnh báo cần đối chiếu).",
};

export function ruleAssurance(code: string): RuleAssurance {
  if (DETERMINISTIC.has(code)) return { verification: "DETERMINISTIC", outcome: "FAIL", note: "Kiểm tra nhất quán dữ liệu; phát hiện là lỗi dữ liệu cần sửa." };
  const kind = ruleBasisKind(code);
  return { verification: "NEEDS_VERIFICATION", outcome: "REVIEW_REQUIRED", note: `Cảnh báo cần đối chiếu hồ sơ; căn cứ pháp lý/chuyên môn chưa được xác minh trong hệ thống, không dùng làm căn cứ kết luận xuất toán.${kind ? " " + BASIS_NOTE[kind] : ""}` };
}
