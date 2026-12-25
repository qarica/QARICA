export function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function humanStatus(status?: string | null) {
  if (!status) return "-";
  const map: Record<string, string> = {
    NOT_STARTED: "Chưa thực hiện",
    IDENTIFIED: "Đã nhận diện",
    ASSESSED: "Đã đánh giá",
    TREATMENT_REQUIRED: "Cần xử lý",
    IN_TREATMENT: "Đang xử lý",
    RESIDUAL_REVIEW: "Đánh giá rủi ro còn lại",
    RISK_ACCEPTED: "Đã chấp nhận rủi ro",
    MONITORING: "Đang theo dõi",
    EVALUATED: "Đã đánh giá kết quả",
    IN_PROGRESS: "Đang thực hiện",
    EVIDENCE_SUBMITTED: "Đã nộp minh chứng",
    VERIFYING: "Chờ xác minh",
    RETURNED: "Trả lại bổ sung",
    COMPLETED: "Hoàn thành",
    CANCELLED: "Đã hủy",
    NOT_APPLICABLE: "Không áp dụng",
    OPEN: "Đang mở",
    TODO: "Chưa thực hiện",
    ACTIVE: "Đang hoạt động",
    CLOSED: "Đã đóng",
    DRAFT: "Nháp",
    PENDING: "Chờ xử lý",
    PENDING_APPROVAL: "Chờ phê duyệt",
    APPROVED: "Đã phê duyệt",
    ON_HOLD: "Tạm dừng",
    ARCHIVED: "Lưu trữ",
    INACTIVE: "Ngưng hoạt động",
    RETIRED: "Ngưng sử dụng",
    SCHEDULED: "Cần kiểm",
    AWAITING_CONFIRMATION: "Chờ QLCL xác nhận",
    CONFIRMED: "Đã xác nhận",
    PUBLISHED: "Đã phát hành",
    VALID: "Hợp lệ",
    INVALID: "Không hợp lệ",
    REJECTED: "Từ chối",
    EXPIRED: "Hết hiệu lực",
    SUBMITTED: "Đã gửi",
    VERIFIED: "Đã xác minh",
    EFFECTIVE: "Có hiệu lực",
    INEFFECTIVE: "Chưa hiệu lực",
    GENERATED: "Đã sinh",
    SKIPPED: "Bỏ qua",
    REOPENED: "Mở lại",
    REPORTED: "Đã báo cáo",
    TRIAGED: "Đã phân loại",
    INVESTIGATION_REQUIRED: "Cần điều tra",
    INVESTIGATING: "Đang điều tra",
    ACTION_FOLLOW_UP: "Theo dõi khắc phục",
    AWAITING_CLOSURE: "Chờ kết thúc",
    OVERDUE: "Quá hạn",
    LOCKED: "Đã khóa",
    ROOT_CAUSE_ANALYSIS: "Đang phân tích RCA",
    EFFECTIVENESS_REVIEW: "Đánh giá hiệu lực",
    PLANNED: "Đã lên kế hoạch",
    MEETS_TARGET: "Đạt mục tiêu",
    OUT_OF_TARGET: "Ngoài mục tiêu",
    NOT_EVALUATED: "Chưa đánh giá",
  };
  return map[status] || status.replaceAll("_", " ");
}

/** Mã kỹ thuật của chỉ số (cách tính, chiều mong muốn, nguồn số liệu) -> nhãn tiếng Việt cho người dùng. */
const INDICATOR_CODE_LABEL: Record<string, string> = {
  RAW: "Giá trị trực tiếp",
  PERCENTAGE: "Tỷ lệ %",
  RATIO: "Tỷ số",
  RATE: "Tỷ suất",
  AVERAGE: "Trung bình",
  COUNT: "Số lượng",
  HIGHER_IS_BETTER: "Càng cao càng tốt",
  LOWER_IS_BETTER: "Càng thấp càng tốt",
  MANUAL: "Nhập tay",
  QARICA_AUTO: "Tự tính từ QARICA",
  SCHEDULED_AUTO: "Tự tính theo lịch",
};

export function humanIndicatorCode(code?: string | null) {
  if (!code) return "-";
  return INDICATOR_CODE_LABEL[code] || humanStatus(code);
}
