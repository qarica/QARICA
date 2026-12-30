// Gợi ý ICD và hướng xử lý khi ICD của ca không khớp quy tắc chỉ định / chống chỉ định (dùng chung cho DVKT, thuốc, VTYT).
// Chỉ nêu mã có trong bảng quy tắc; không tự suy ra mã mới.
const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim().toUpperCase()).filter(Boolean))].sort();

/** Danh sách mã gọn: tối đa `max` mã, phần còn lại ghi số lượng. */
export function icdListText(codes: string[], max = 20): string {
  // Khoảng mã ghi "E10~E14" trong quy tắc thì hiển thị "E10–E14" cho dễ đọc, giống các thẻ ICD.
  const u = uniq(codes).map((c) => c.replace(/~/g, "–"));
  return u.length > max ? `${u.slice(0, max).join(", ")} và ${u.length - max} mã khác` : u.join(", ");
}

/** ICD của ca không thuộc nhóm chỉ định. */
export function icdMismatchAdvice(allowed: string[]): string {
  return `ICD được chấp nhận: ${icdListText(allowed)}. Hướng xử lý: (1) nếu người bệnh có bệnh thuộc các mã trên thì ghi vào ICD chính hoặc ICD kèm theo; (2) nếu chỉ định vì triệu chứng, theo dõi hay biến chứng thì bệnh án cần ghi rõ lý do chỉ định để giải trình; (3) nếu không có chỉ định phù hợp thì không đề nghị quỹ BHYT thanh toán dòng này.`;
}

/** Ca chưa có ICD mà mục có quy tắc chỉ định. */
export function icdMissingAdvice(allowed: string[]): string {
  return `Nhập ICD chính (và ICD kèm theo nếu có). ICD được chấp nhận: ${icdListText(allowed)}.`;
}

/** ICD của ca thuộc nhóm chống chỉ định. */
export function icdContraAdvice(denied: string[]): string {
  return `Mã chống chỉ định: ${icdListText(denied)}. Hướng xử lý: kiểm lại chẩn đoán đã mã hóa; nếu chẩn đoán đúng thì cần lý do chuyên môn ghi trong bệnh án (hội chẩn) để giải trình, không có thì không đề nghị quỹ BHYT thanh toán dòng này.`;
}
