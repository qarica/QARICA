import type { ReviewLine } from "./bhyt-review-engine";

/**
 * "Làm cùng ngày" xét theo ngày THỰC HIỆN (NGAY_TH_YL), không theo ngày ra y lệnh (NGAY_YL).
 * Chỉ khi một trong hai dòng thiếu ngày thực hiện mới so ngày y lệnh của cả hai (không trộn ngày thực hiện dòng này với ngày y lệnh dòng kia).
 */
const d10 = (s?: string | null) => (s ?? "").slice(0, 10);
export const bothExecDated = (a: ReviewLine, b: ReviewLine) => !!d10(a.exec_date) && !!d10(b.exec_date);
export const sameDoneDay = (a: ReviewLine, b: ReviewLine): boolean => {
  if (bothExecDated(a, b)) return d10(a.exec_date) === d10(b.exec_date);
  return !!d10(a.order_date) && !!d10(b.order_date) && d10(a.order_date) === d10(b.order_date);
};
/** Như sameDoneDay, nhưng thiếu ngày (không so được) thì coi là có thể cùng ngày. */
export const sameDoneDayOrUnknown = (a: ReviewLine, b: ReviewLine): boolean => {
  if (bothExecDated(a, b)) return d10(a.exec_date) === d10(b.exec_date);
  return !d10(a.order_date) || !d10(b.order_date) || d10(a.order_date) === d10(b.order_date);
};
/** Ngày thực hiện của một dòng; không có thì dùng ngày y lệnh. Dùng để gom theo ngày/tháng. */
export const doneDay = (l: ReviewLine): string | null => d10(l.exec_date) || d10(l.order_date) || null;
/**
 * Cùng ngày theo NGÀY Y LỆNH (NGAY_YL). Dùng cho các cặp quy tắc mà bộ quy tắc v2.1 (kỳ 2027) quy định so theo date_only(NGAY_YL),
 * khác quy ước chung "cùng ngày thực hiện" ở trên (người dùng chọn theo đúng bản đặc tả v2.1 ngày 18/12/2026).
 */
export const sameOrderDay = (a: ReviewLine, b: ReviewLine): boolean => !!d10(a.order_date) && d10(a.order_date) === d10(b.order_date);
