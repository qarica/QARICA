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

export function ruleAssurance(code: string): RuleAssurance {
  if (DETERMINISTIC.has(code)) return { verification: "DETERMINISTIC", outcome: "FAIL", note: "Kiểm tra nhất quán dữ liệu; phát hiện là lỗi dữ liệu cần sửa." };
  return { verification: "NEEDS_VERIFICATION", outcome: "REVIEW_REQUIRED", note: "Cảnh báo cần đối chiếu hồ sơ; căn cứ pháp lý/chuyên môn chưa được xác minh trong hệ thống, không dùng làm căn cứ kết luận xuất toán." };
}
