// Mỗi menu trả lời MỘT câu hỏi để người dùng nhớ nhanh "vào đây khi nào" (ví dụ Rủi ro = "Cái gì có thể xảy ra?").
// Khớp theo tiền tố đường dẫn dài nhất; thêm menu mới chỉ cần thêm 1 dòng ở đây. Không phụ thuộc tổ chức/năm.
export const MENU_QUESTIONS: { prefix: string; question: string }[] = [
  { prefix: "/dashboard", question: "Hôm nay bệnh viện ổn không, việc gì cần tôi quyết định?" },
  { prefix: "/plans", question: "Năm nay ta cam kết làm gì, tiến độ tới đâu?" },
  { prefix: "/calendar", question: "Khi nào, ai, làm việc gì?" },
  { prefix: "/indicators", question: "Con số chất lượng đang tốt lên hay xấu đi?" },
  { prefix: "/monitoring", question: "Ngoài hiện trường có đang làm đúng không?" },
  { prefix: "/assessments", question: "So với chuẩn, ta đạt tới đâu? (tự chấm · đoàn ngoài · audit)" },
  { prefix: "/external-assessments", question: "So với chuẩn, ta đạt tới đâu? (tự chấm · đoàn ngoài · audit)" },
  { prefix: "/audits", question: "So với chuẩn, ta đạt tới đâu? (tự chấm · đoàn ngoài · audit)" },
  { prefix: "/incidents", question: "Chuyện gì đã xảy ra với người bệnh, ai đang phản ánh?" },
  { prefix: "/feedback", question: "Chuyện gì đã xảy ra với người bệnh, ai đang phản ánh?" },
  { prefix: "/safety-alerts", question: "Ta đã rút ra bài học gì để người khác không mắc lại?" },
  { prefix: "/risks", question: "Cái gì có thể xảy ra?" },
  { prefix: "/fmea", question: "Cái gì có thể xảy ra?" },
  { prefix: "/findings", question: "Chỗ nào chưa đạt, đã sửa chưa?" },
  { prefix: "/capa", question: "Sửa tận gốc thế nào để không lặp lại?" },
  { prefix: "/improvement", question: "Ta có thể làm tốt hơn ở đâu?" },
  { prefix: "/evidence", question: "Bằng chứng nằm ở đâu?" },
  { prefix: "/analytics", question: "Xu hướng chung toàn viện ra sao?" },
  { prefix: "/emr", question: "Bệnh án điện tử triển khai tới đâu, đủ điều kiện go-live chưa?" },
  { prefix: "/hsba-audit", question: "Hồ sơ và điều trị có đạt chuẩn không?" },
  { prefix: "/bhyt-review", question: "Hồ sơ nào có nguy cơ bị xuất toán BHYT?" },
  { prefix: "/clinical-meetings", question: "Chuyên môn đã họp bàn và thống nhất những gì?" },
  { prefix: "/technique-catalog", question: "Khoa nào được làm kỹ thuật nào, đã đúng danh mục chưa?" },
  { prefix: "/physician-license", question: "Ai được hành nghề, giấy phép còn hạn không?" },
  { prefix: "/practitioner-credentials", question: "Ai được hành nghề, giấy phép còn hạn không?" },
  { prefix: "/incoming-documents", question: "Công văn nào vừa đến, ai xử lý, xong chưa?" },
  { prefix: "/document-publications", question: "Văn bản nào đang có hiệu lực, ai đã được phổ biến?" },
  { prefix: "/procedure-trainings", question: "Văn bản nào đang có hiệu lực, ai đã được phổ biến?" },
  { prefix: "/tu-doc-hieu", question: "Văn bản nào đang có hiệu lực, ai đã được phổ biến?" },
  { prefix: "/medical-equipment", question: "Thiết bị nào đang dùng, cái nào cần bảo trì/kiểm định?" },
  { prefix: "/lab-supplies", question: "Còn bao nhiêu hóa chất/vật tư, lô nào sắp hết hạn?" },
  { prefix: "/infection-control", question: "Có đang lây nhiễm trong bệnh viện không, nhân viên có rửa tay đúng không?" },
  { prefix: "/tasks", question: "Việc nào đang chờ tôi làm?" },
  { prefix: "/admin", question: "Ai dùng được chức năng gì, danh mục nào dùng chung?" },
];

export function menuQuestionForPath(pathname: string): string | null {
  const path = pathname.split("?")[0];
  let best: { prefix: string; question: string } | null = null;
  for (const item of MENU_QUESTIONS) {
    if ((path === item.prefix || path.startsWith(item.prefix + "/")) && (!best || item.prefix.length > best.prefix.length)) best = item;
  }
  return best?.question ?? null;
}
