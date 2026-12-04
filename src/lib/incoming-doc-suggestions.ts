// Gợi ý nghiệp vụ theo từ khóa trong trích yếu công văn đến (chỉ gợi ý, không tự tạo dữ liệu).
const RULES: { key: string; label: string; test: RegExp }[] = [
  { key: "training", label: "Nên lập kế hoạch đào tạo/tập huấn", test: /(đào tạo|tập huấn|huấn luyện|bồi dưỡng)/i },
  { key: "report", label: "Nên giao nhiệm vụ lập báo cáo", test: /(báo cáo|thống kê|tổng hợp số liệu)/i },
  { key: "inspection", label: "Nên chuẩn bị đón đoàn kiểm tra/đánh giá", test: /(kiểm tra|thanh tra|đánh giá|giám sát|đoàn)/i },
  { key: "safety", label: "Liên quan an toàn người bệnh/sự cố - xem xét CAPA", test: /(an toàn người bệnh|sự cố|nhiễm khuẩn|phòng chống dịch|an toàn)/i },
];

export function suggestForDocument(summary: string) {
  const text = String(summary || "");
  return RULES.filter((r) => r.test.test(text)).map(({ key, label }) => ({ key, label }));
}

/** Các mốc nhắc trước hạn: 7 ngày, 3 ngày, đến hạn. */
export const DOC_REMINDER_MILESTONES = [7, 3, 0] as const;
export function docReminderMilestone(daysLeft: number) {
  return (DOC_REMINDER_MILESTONES as readonly number[]).includes(daysLeft) ? daysLeft : null;
}
