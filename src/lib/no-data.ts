// Hiển thị số liệu khi chưa có dữ liệu: mẫu số bằng 0 thì không có tỷ lệ,
// không được hiện "0%" (đọc thành "kết quả kém") hay "hết hàng" (đọc thành
// "cần đặt hàng gấp"). Dùng chung cho Tổng quan, Giám sát, Kho xét nghiệm.
export const NO_DATA_TEXT = "—";

export function percentOrNull(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(denominator) || denominator <= 0) return null;
  return Math.round((numerator / denominator) * 100);
}

export function percentText(numerator: number, denominator: number): string {
  const pct = percentOrNull(numerator, denominator);
  return pct === null ? NO_DATA_TEXT : `${pct}%`;
}
