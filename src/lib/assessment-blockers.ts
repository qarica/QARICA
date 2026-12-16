// Lý do nút chuyển bước của đợt tự đánh giá đang bị khoá, viết bằng lời cho người dùng QLCL.
// Điều kiện phải khớp với nút trong assessment-workflow-client và kiểm tra ở máy chủ.

export function assessmentStartBlockers(scope: number): string[] {
  return scope < 1 ? ["Đợt chưa có tiêu chí nào trong phạm vi. Kiểm tra lại bộ tiêu chí và phạm vi của đợt."] : [];
}

export function assessmentReviewBlockers(scope: number, submitted: number, evidence: number): string[] {
  const out: string[] = [];
  if (scope < 1) out.push("Đợt chưa có tiêu chí nào trong phạm vi.");
  else if (submitted < scope) out.push(`Còn ${scope - submitted}/${scope} tiêu chí chưa gửi. Lọc "Chưa gửi" ở Bảng tự đánh giá để xem, hoặc nhập phiếu khoa gửi về.`);
  if (evidence < 1) out.push("Đợt chưa có minh chứng chung nào. Bấm \"+ Minh chứng\" ở mục Minh chứng & trao đổi để thêm ít nhất 1 file.");
  return out;
}
