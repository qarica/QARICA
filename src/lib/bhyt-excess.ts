import type { ReviewLine } from "./bhyt-review-engine";

/** Số lượng hợp lệ của dòng (số hữu hạn > 0); thiếu/không hợp lệ → null. KHÔNG tự điền 1: dòng thiếu số lượng không được đếm và không bị tính tiền. */
export const qtyOf = (l: ReviewLine): number | null => (typeof l.quantity === "number" && Number.isFinite(l.quantity) && l.quantity > 0 ? l.quantity : null);
/** Tổng số lượng của các dòng có số lượng hợp lệ (cận dưới chắc chắn của số lần) và số dòng thiếu số lượng. */
export const qtyKnown = (ls: ReviewLine[]): { known: ReviewLine[]; unknown: number; sum: number } => {
  const known = ls.filter((l) => qtyOf(l) !== null);
  return { known, unknown: ls.length - known.length, sum: known.reduce((n, l) => n + qtyOf(l)!, 0) };
};

const nonnegative = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
export type LineAmountDetail = { value: number | null; /** Nguồn của số tiền: cột thành tiền (BH/không rõ) hoặc đơn giá × số lượng (× tỷ lệ). null = không xác định. */ source: "AMOUNT_BH" | "AMOUNT_UNKNOWN" | "UNIT_PRICE_X_QTY" | null; reason?: string };
const ratioOk = (r: unknown): r is number => typeof r === "number" && Number.isFinite(r) && r > 0 && r <= 100;
/**
 * Thành tiền dòng THEO GIÁ BHYT — nguồn DUY NHẤT cho mọi engine. KHÔNG dùng giá bệnh viện thay giá BHYT, KHÔNG mặc định số lượng:
 *  - cột thành tiền hợp lệ (hữu hạn ≥ 0): dùng nếu nguồn là BH/không rõ; nếu header ghi rõ BV (giá bệnh viện) → null (không biết giá BHYT);
 *  - cột thành tiền có nhưng hỏng (NaN/âm/Infinity) → null (không quay sang đơn giá);
 *  - thiếu thành tiền: đơn giá (không phải đơn giá BV) × số lượng hợp lệ (>0) × TYLE_TT_DV/100 × TYLE_TT_BH/100 (chỉ khi tỷ lệ hợp lệ 0–100), kết quả phải hữu hạn ≥ 0;
 *  - thiếu số lượng/đơn giá → null.
 * Đây là tiền NGHI VẤN theo giá BHYT, KHÔNG phải số quỹ BHYT phải thu hồi (xem bhyt-money.ts fundEstimate).
 */
export function lineAmountDetail(l: ReviewLine): LineAmountDetail {
  const basis = l.amount_basis;
  if (l.amount !== null && l.amount !== undefined) {
    if (!nonnegative(l.amount)) return { value: null, source: null, reason: "Thành tiền không hợp lệ (NaN/âm/Infinity)." };
    if (basis === "BV") return { value: null, source: null, reason: "Thành tiền là giá bệnh viện (THANH_TIEN_BV), chưa có giá BHYT." };
    return { value: l.amount, source: basis === "BH" ? "AMOUNT_BH" : "AMOUNT_UNKNOWN" };
  }
  const q = qtyOf(l);
  if (q === null) return { value: null, source: null, reason: "Thiếu thành tiền và số lượng hợp lệ." };
  if (!nonnegative(l.unit_price)) return { value: null, source: null, reason: "Thiếu thành tiền và đơn giá hợp lệ." };
  if (l.unit_price_basis === "BV") return { value: null, source: null, reason: "Đơn giá là giá bệnh viện (DON_GIA_BV), chưa có giá BHYT." };
  let a = l.unit_price * q;
  for (const r of [l.pay_ratio, l.bh_ratio]) { if (r === null || r === undefined) continue; if (!ratioOk(r)) return { value: null, source: null, reason: "Tỷ lệ thanh toán không hợp lệ." }; a = a * r / 100; }
  return nonnegative(a) ? { value: a, source: "UNIT_PRICE_X_QTY" } : { value: null, source: null, reason: "Phép nhân không hữu hạn." };
}
export const lineAmount = (l: ReviewLine): number | null => lineAmountDetail(l).value;
const amountOf = lineAmount;
/**
 * Phần chi phí vượt số lần được thanh toán trong ngày: giữ lại `allowed` đơn vị có đơn giá CAO NHẤT (cách tính ít buộc tội nhất), phần còn lại là vượt.
 * Dòng thiếu số lượng bị bỏ qua (không giữ, không tính vượt). Phương pháp "giữ đơn vị giá cao nhất" là ƯỚC TÍNH BẢO THỦ, KHÔNG phải công thức pháp lý: văn bản quy định thanh toán 01 lần/ngày không nói lần nào được thanh toán; cơ quan giám định có thể chọn dòng khác → số tiền chỉ là cận dưới "ít nhất vượt", cần đối chiếu.
 * Trả về từng dòng nguồn với số tiền vượt của CHÍNH dòng đó (≤ thành tiền dòng) để amount guard so sánh đúng; dòng thiếu thành tiền → null (chưa xác định).
 */
export function excessByLine(ls: ReviewLine[], allowed: number): { l: ReviewLine; amount: number | null }[] {
  if (!nonnegative(allowed)) return [];
  const items = ls.map((l) => { const q = qtyOf(l); const a = lineAmount(l); return { l, q: q ?? 0, up: a !== null && q !== null && nonnegative(a / q) ? a / q : null }; });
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

/** Ghi chú gắn vào mô tả phát hiện có số tiền tính bằng excessByLine. */
export const EXCESS_NOTE = "Số tiền là ước tính cận dưới (giữ lại đơn vị giá cao nhất, phần còn lại vượt); văn bản không chỉ định lần nào được thanh toán nên cơ quan giám định có thể chọn khác.";

/**
 * Phân bổ NGUYÊN (đồng) tổng `total` cho các mục theo trọng số, bảo đảm: tổng phân bổ = round(total); mỗi mục ≤ floor(cap);
 * kết quả KHÔNG phụ thuộc thứ tự đầu vào (phần dư làm tròn theo phần lẻ giảm dần, hòa → theo `key` tăng dần).
 * Trả null nếu tổng cap không đủ chứa total (không tự cắt để che mâu thuẫn).
 */
export function allocateIntegral(total: number, items: { key: string; weight: number; cap: number }[]): number[] | null {
  const T = Math.round(total);
  const n = items.length;
  if (!nonnegative(total) || !Number.isSafeInteger(T) || items.some(x => !nonnegative(x.cap) || !nonnegative(x.weight) || x.cap > Number.MAX_SAFE_INTEGER) || new Set(items.map(x => x.key)).size !== n) return null;
  if (T === 0) return items.map(() => 0);
  const caps = items.map((x) => Math.max(0, Math.floor(x.cap + 1e-9)));
  const sumCaps = caps.reduce((a, b) => a + b, 0);
  if (!Number.isSafeInteger(sumCaps) || sumCaps < T) return null;
  const w = items.map((x, i) => Math.min(Math.max(0, x.weight), caps[i]));
  const sw = w.reduce((a, b) => a + b, 0);
  let real: number[];
  if (sw >= T) real = w.map((x) => T * (x / sw));
  else {
    const slack = caps.map((c, i) => c - w[i]); const ss = slack.reduce((a, b) => a + b, 0);
    real = w.map((x, i) => x + (T - sw) * (slack[i] / ss));
  }
  const out = real.map((r, i) => Math.min(caps[i], Math.floor(r + 1e-9)));
  let left = T - out.reduce((a, b) => a + b, 0);
  const order = [...Array(n).keys()].sort((a, b) => (real[b] - Math.floor(real[b] + 1e-9)) - (real[a] - Math.floor(real[a] + 1e-9)) || (items[a].key < items[b].key ? -1 : items[a].key > items[b].key ? 1 : 0));
  for (let guard = 0; left > 0 && guard < n + 1; guard++) for (const i of order) { if (left <= 0) break; if (out[i] < caps[i]) { out[i]++; left--; } }
  return left === 0 ? out : null;
}
