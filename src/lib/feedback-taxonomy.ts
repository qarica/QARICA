// Danh mục chuẩn cho phản ánh/góp ý (trước đây nhập chữ tự do nên dữ liệu không thống nhất, không lọc/thống kê được).
export const FEEDBACK_TYPES = [
  { value: "COMPLAINT", label: "Khiếu nại / Phản ánh tiêu cực" },
  { value: "SUGGESTION", label: "Góp ý / Đề xuất" },
  { value: "PRAISE", label: "Khen ngợi" },
  { value: "INQUIRY", label: "Hỏi đáp / Yêu cầu hỗ trợ" },
] as const;
export const FEEDBACK_CHANNELS = [
  { value: "DIRECT", label: "Trực tiếp tại khoa/phòng" },
  { value: "SUGGESTION_BOX", label: "Hộp thư góp ý" },
  { value: "HOTLINE", label: "Đường dây nóng" },
  { value: "EMAIL_WEB", label: "Email / Website / Zalo" },
  { value: "SURVEY", label: "Phiếu khảo sát hài lòng" },
  { value: "SOCIAL", label: "Mạng xã hội / Báo chí" },
  { value: "OTHER", label: "Khác" },
] as const;
const labelOf = (list: readonly { value: string; label: string }[], v?: string | null) => list.find((x) => x.value === v)?.label || (v ? String(v) : "");
export const feedbackTypeLabel = (v?: string | null) => labelOf(FEEDBACK_TYPES, v) || "Chưa phân loại";
export const feedbackChannelLabel = (v?: string | null) => labelOf(FEEDBACK_CHANNELS, v) || "-";
