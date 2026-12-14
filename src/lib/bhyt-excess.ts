import type { ReviewLine } from "./bhyt-review-engine";

const amountOf = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);
/**
 * Phần chi phí vượt số lần được thanh toán trong ngày: giữ lại `allowed` đơn vị có đơn giá CAO NHẤT (cách tính ít buộc tội nhất), phần còn lại là vượt.
 * Trả về từng dòng nguồn với số tiền vượt của CHÍNH dòng đó (≤ thành tiền dòng) để amount guard so sánh đúng; dòng thiếu thành tiền → null (chưa xác định).
 */
export function excessByLine(ls: ReviewLine[], allowed: number): { l: ReviewLine; amount: number | null }[] {
  const items = ls.map((l) => { const q = l.quantity ?? 1; const a = amountOf(l); return { l, q, up: a !== null && q > 0 ? a / q : null }; });
  items.sort((x, y) => (y.up ?? -1) - (x.up ?? -1));
  let left = allowed;
  const out: { l: ReviewLine; amount: number | null }[] = [];
  for (const it of items) {
    const keep = Math.min(it.q, Math.max(0, left)); left -= keep;
    const over = it.q - keep;
    if (over > 1e-9) out.push({ l: it.l, amount: it.up === null ? null : Math.round(it.up * over) });
  }
  return out;
}
