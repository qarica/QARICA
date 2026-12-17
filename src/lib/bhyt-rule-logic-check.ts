import { EXT_LOGIC_CHECK } from "./bhyt-rule-ext-all";
/**
 * Tiến độ xác minh LOGIC THỰC THI của từng quy tắc — TÁCH RIÊNG với xác minh căn cứ pháp lý (`bhyt-rule-legal.ts`).
 *  - `RULE_LEGAL[...].verification = ORIGINAL_READ` chỉ nghĩa là đã đọc bản gốc.
 *  - `RULE_LOGIC_CHECK[code].status`:
 *      FULL    = toàn bộ điều kiện, ngoại lệ, ngưỡng của đoạn văn bản đã đọc đều được mã runtime thực thi và có test (vi phạm / hợp lệ / biên / thiếu dữ liệu);
 *      PARTIAL = còn điều kiện không kiểm được từ dữ liệu file (ghi trong `gaps`): quy tắc chỉ cảnh báo đối chiếu, thiếu dữ liệu = "chưa đánh giá được", không phải "Đạt".
 *  Chỉ đưa vào bảng này quy tắc ĐÃ có căn cứ ORIGINAL_READ (xem test). Quy tắc không có trong bảng = chưa đối chiếu logic với bản gốc.
 */
export type LogicCheck = { status: "FULL" | "PARTIAL"; checked_at: string; gaps: string };

const D = "2026-12-17";
const RULE_LOGIC_CHECK_BASE: Record<string, LogicCheck> = {
  DVKT_COGNITIVE_TRAINING_OVER_CAP: { status: "FULL", checked_at: D, gaps: "" },
  DVKT_ADL_TRAINING_OVER_CAP: { status: "PARTIAL", checked_at: D, gaps: "Mục 27: tối đa 10 lần/đợt và không quá 02 DVKT/ngày. Mã đếm số MÃ dịch vụ khác nhau mỗi ngày; chưa xác minh trường hợp một mã làm nhiều lần/ngày (kiểm toán g6, 17/12/2026) — hạ từ FULL cho đến khi đối chiếu số lượng." },
  DVKT_JOINT_INJECTION_OVER_CASE_CAP: { status: "PARTIAL", checked_at: D, gaps: "Một hồ sơ được xem là một đợt (cần xác minh); vị trí/bên lấy từ tên dịch vụ, không rõ bên → chưa đánh giá được; thiếu mã người bệnh/ngày → chưa đánh giá được 3 đợt/12 tháng." },
  LAB_PROCALCITONIN_OVER_ONCE_PER_DAY: { status: "PARTIAL", checked_at: D, gaps: "Dòng thiếu mã người bệnh chỉ xét trong hồ sơ của nó; không phân biệt được sốc nhiễm trùng/nhiễm trùng nặng ngoài mã ICD; chưa đánh giá điều kiện PCT ≤ 2 lần giá trị tham chiếu (file không có giá trị tham chiếu); mục đích theo dõi điều trị cần hồ sơ." },
  LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX: { status: "PARTIAL", checked_at: D, gaps: "Ánh xạ ICD là của QARICA; chỉ định d/đ/e xét thêm theo tên dịch vụ phẫu thuật cùng ca; mức độ tổn thương phổi kẽ cần hồ sơ." },
  LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS: { status: "PARTIAL", checked_at: D, gaps: "“Nghi ngờ ho máu” không có ICD riêng; ánh xạ ICD là của QARICA." },
  LAB_NEED_BNP_NO_HEART_FAILURE_RENAL: { status: "PARTIAL", checked_at: D, gaps: "Điều chỉnh mức giá BNP/Pro-BNP theo suy thận; hệ thống không tính chênh lệch giá." },
  LAB_NEED_PICCO_NO_SHOCK: { status: "PARTIAL", checked_at: D, gaps: "Điều kiện “không đáp ứng truyền dịch” cần hồ sơ; chỉ mã sốc là chỉ báo; ICD 4 ký tự chưa đối chiếu danh mục Việt Nam (QĐ 4469)." },
  LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING: { status: "PARTIAL", checked_at: D, gaps: "Chất độc cụ thể và mức độ nặng cần hồ sơ; ICD T36–T65 chỉ là chỉ báo." },
  DVKT_HDF_ONLINE_FREQUENCY: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm tối đa 1 lần/tháng; nhánh cường cận giáp thứ phát, Amyloidosis cần dữ liệu cận lâm sàng/hồ sơ." },
  DVKT_BURN_BATH_OVER_CASE_CAP: { status: "PARTIAL", checked_at: D, gaps: "Không kiểm diện tích/số vùng bỏng, nhiễm khuẩn, số lần/tuần." },
  DVKT_WHIRLPOOL_OVER_CASE_CAP: { status: "PARTIAL", checked_at: D, gaps: "Không kiểm điều kiện bệnh (Sudeck, mỏm cụt đau)." },
  DVKT_SWALLOW_VISIT_COUNT: { status: "PARTIAL", checked_at: D, gaps: "Không kiểm chẩn đoán rối loạn nuốt." },
  DVKT_WHEELCHAIR_TRAINING_OVER_CAP: { status: "PARTIAL", checked_at: D, gaps: "Không xác định “lần đầu sử dụng”." },
  DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP: { status: "PARTIAL", checked_at: D, gaps: "Không xác định “lần đầu sử dụng”." },
  DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP: { status: "PARTIAL", checked_at: D, gaps: "Không xác định “lần đầu sử dụng”." },
};
export const RULE_LOGIC_CHECK: Record<string, LogicCheck> = { ...RULE_LOGIC_CHECK_BASE, ...EXT_LOGIC_CHECK };
