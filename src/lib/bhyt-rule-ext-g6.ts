import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G6 (căn cứ pháp lý, đối chiếu logic, số hiệu sửa logic). CHỈ nhóm này được sửa file này.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json). Giá trị ghi đè bảng nền cùng khóa.
 */
export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  // Chỉ nguyên tắc chung được đọc; từng cặp dịch vụ là dữ liệu cấu hình của tổ chức (bhyt_review_exclusions), chưa có nguồn văn bản theo cặp → PARTIAL.
  NOT_CONCURRENT: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT (https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf)", clause: "Điều 4 khoản 4 điểm a, b (không thanh toán DVKT thuộc quy trình của DVKT khác đã tính trong cơ cấu giá; DVKT có kết quả tính từ DVKT khác)", effective_from: "2025-01-01", note: "Đã đọc nguyên tắc chung. Danh mục cặp là cấu hình tổ chức, chưa xác minh từng cặp và chiều loại bỏ (cặp đối xứng) nên không tính tiền." }],
};
export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {};
export const LOGIC_REV_EXT: Record<string, number> = {
  PRICE_ABOVE_NQ: 3,
  NOT_CONCURRENT: 2,
  DUPLICATE_ITEM: 2,
  REF_PTTT_NO_ANESTHESIA_PRICE: 2,
  REF_PTTT_GT_PRICE_AVAILABLE: 2,
  TOPIC_CANDIDATE_REVIEW: 2,
};
