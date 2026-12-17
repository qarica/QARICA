import { drugRuleSource } from "./bhyt-lab-drug-rules";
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
  // XML_TOTAL_BALANCE không ở đây: đẳng thức cân đối là suy luận của QARICA (căn cứ PARTIAL, chưa có điều khoản nêu), nên chỉ là "cần đối chiếu".
  "XML_PP_DIEU_TRI_BLANK", "XML_TRANSFER_IN_INCOMPLETE", "XML_TRANSFER_OUT_MISMATCH",
  "DQ_RESULT_BEFORE_ORDER", "DQ_ADMIT_AFTER_DISCHARGE", "DQ_INVALID_GENDER", "DQ_ORDER_OUTSIDE_STAY", "DQ_CLS_NO_RESULT_DATE",
  "DUPLICATE_ITEM",
]);

/**
 * Loại căn cứ của quy tắc thuốc, xác định theo NGUỒN THỰC TẾ của từng quy tắc (văn bản trích dẫn + vai trò trong dữ liệu quy tắc), KHÔNG suy từ tiền tố mã.
 * Bốn loại không được trộn: điều kiện thanh toán BHYT (VBHN 15/TT 20/TT 30/TT 24) ≠ chống chỉ định ≠ cảnh báo an toàn (tương tác QĐ 5948) ≠ hướng dẫn sử dụng (HDSD/Dược thư: liều, khoảng cách, chỉ định theo nhãn).
 * Thông báo sau kỳ giám định / thư của cơ quan quản lý là AUDIT_NOTICE: không phải văn bản thanh toán.
 */
export type RuleBasisKind = "PAYMENT_CONDITION" | "CONTRAINDICATION" | "SAFETY_WARNING" | "USAGE_GUIDANCE" | "AUDIT_NOTICE";
export type BasisVerification = "ORIGINAL_READ" | "PARTIAL" | "NONE";
export type RuleBasis = { kind: RuleBasisKind; verification: BasisVerification; source: string };
const PAYMENT_DOC = /VBHN 1[457]\/VBHN-BYT|TT ?\d+\/20\d\d\/TT-BYT|TT ?\d+\/20\d\d\b|PL I STT/;
const NOTICE = /Thông báo sau kỳ giám định|CV \d+\/QLD|nguồn 3 STT/;
const GUIDANCE = /HDSD|Hướng dẫn sử dụng|Dược thư/;
/** Phân loại từ văn bản trích dẫn thật + vai trò của quy tắc. */
export function classifyBasis(source: string, role: "INDICATION" | "CONTRAINDICATION" | "PAYMENT" | "PAIR" | "INTERVAL" | "DOSE"): RuleBasis {
  const unverified = /chưa đối chiếu|chưa xác minh|QARICA suy|ánh xạ|OCR|sheet khoa Dược|cần khoa Dược/.test(source);
  const read = /đã đối chiếu|đã đọc văn bản gốc|ảnh trang gốc/.test(source);
  const verification: BasisVerification = read && !unverified ? "ORIGINAL_READ" : read ? "PARTIAL" : "NONE";
  let kind: RuleBasisKind;
  if (role === "PAIR") kind = "SAFETY_WARNING";
  else if (role === "INTERVAL" || role === "DOSE") kind = "USAGE_GUIDANCE";
  else if (role === "CONTRAINDICATION") kind = "CONTRAINDICATION";
  else if (/Thông báo sau kỳ giám định/.test(source)) kind = "AUDIT_NOTICE";
  else if (PAYMENT_DOC.test(source)) kind = "PAYMENT_CONDITION";
  else if (NOTICE.test(source)) kind = "AUDIT_NOTICE";
  else if (GUIDANCE.test(source)) kind = "USAGE_GUIDANCE";
  else kind = "AUDIT_NOTICE";
  return { kind, verification, source };
}
/** Nguồn thực tế các quy tắc hạng bệnh viện (đối chiếu danh mục theo hạng do tổ chức khai báo/TT 20/2022 PL I): điều kiện thanh toán, ngoại lệ loại hình cơ sở/khoa chưa kiểm được. */
const REF_BASIS: Record<string, string> = {
  REF_DRUG_GRADE_CONDITION: "TT 20/2022/TT-BYT Phụ lục I (ghi chú hạng bệnh viện); VBHN 15/VBHN-BYT — ngoại lệ chuyên khoa/khoa chưa kiểm được",
  REF_GRADE_ZOLEDRONIC: "TT 20/2022/TT-BYT Phụ lục I STT 93 (zoledronic) — ngoại lệ Bệnh viện Lão khoa/khoa chưa kiểm được",
  REF_DRUG_WRONG_GRADE: "Danh mục thuốc do tổ chức nạp (cột hạng bệnh viện), TT 20/2022/TT-BYT",
};
export function ruleBasis(code: string): RuleBasis | null {
  if (REF_BASIS[code]) return classifyBasis(REF_BASIS[code], "PAYMENT");
  const s = drugRuleSource(code);
  return s ? classifyBasis(s.basis, s.role) : null;
}
export const ruleBasisKind = (code: string): RuleBasisKind | null => ruleBasis(code)?.kind ?? null;
/** Chỉ quy tắc có căn cứ là điều kiện thanh toán, ĐÃ đối chiếu bản chính và KHÔNG còn ngoại lệ chưa kiểm mới được phép gắn số tiền. */
export const mayAttributeAmount = (b: RuleBasis | null): boolean => !!b && b.kind === "PAYMENT_CONDITION" && b.verification === "ORIGINAL_READ";
const BASIS_NOTE: Record<RuleBasisKind, string> = {
  PAYMENT_CONDITION: "Điều kiện thanh toán trong danh mục thuốc (chỉ có giá trị khi điều khoản đã được đối chiếu bản chính và đủ dữ liệu về ngoại lệ; chưa đủ thì chỉ là cảnh báo cần đối chiếu, không tính tiền).",
  CONTRAINDICATION: "Chống chỉ định theo HDSD/Dược thư/danh mục khoa Dược: cảnh báo an toàn người bệnh, KHÔNG phải điều kiện thanh toán BHYT; không dùng để xuất toán.",
  SAFETY_WARNING: "Cảnh báo an toàn (tương tác thuốc theo QĐ 5948 và danh mục chuyên môn): KHÔNG phải điều kiện thanh toán BHYT; không dùng để xuất toán.",
  USAGE_GUIDANCE: "Hướng dẫn sử dụng (liều, khoảng cách, chỉ định theo nhãn): KHÔNG phải điều kiện thanh toán BHYT; chỉ cần đối chiếu hồ sơ, không tính tiền.",
  AUDIT_NOTICE: "Thông báo/thư của cơ quan quản lý hoặc kỳ giám định: chưa phải văn bản thanh toán; chỉ cần đối chiếu hồ sơ, không tính tiền.",
};

export function ruleAssurance(code: string): RuleAssurance {
  if (DETERMINISTIC.has(code)) return { verification: "DETERMINISTIC", outcome: "FAIL", note: "Kiểm tra nhất quán dữ liệu; phát hiện là lỗi dữ liệu cần sửa." };
  const kind = ruleBasisKind(code);
  return { verification: "NEEDS_VERIFICATION", outcome: "REVIEW_REQUIRED", note: `Cảnh báo cần đối chiếu hồ sơ; căn cứ pháp lý/chuyên môn chưa được xác minh trong hệ thống, không dùng làm căn cứ kết luận xuất toán.${kind ? " " + BASIS_NOTE[kind] : ""}` };
}
