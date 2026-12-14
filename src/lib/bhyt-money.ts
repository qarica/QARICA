import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

/**
 * Các khái niệm tiền của một dòng chi phí (QĐ 130/4750/3176/3556, Bảng 2–3). KHÔNG đồng nhất:
 *  - hospital  = THANH_TIEN_BV = SL × DON_GIA_BV × TYLE_TT_DV/100 (giá bệnh viện)
 *  - bhyt      = THANH_TIEN_BH = SL × DON_GIA_BH × TYLE_TT_DV/100 × TYLE_TT_BH/100 (giá BHYT công nhận; `amount` của hệ thống ưu tiên cột này)
 *  - fund      = T_BHTT (quỹ BHYT thanh toán) = THANH_TIEN_BV × TYLE_TT_BH/100 × MUC_HUONG/100 (nguyên văn chuẩn)
 *  - copay     = T_BNCCT = THANH_TIEN_BH × MUC_HUONG_BH/100 − T_BHTT (người bệnh cùng chi trả)
 *  - patient   = T_BNTT = THANH_TIEN_BV − T_BHTT − T_BNCCT (người bệnh tự trả); T_NGUONKHAC giảm trừ lần lượt vào T_BNTT, T_BNCCT, T_BHTT.
 * Số tiền cảnh báo của hệ thống là phần THANH_TIEN_BH nghi vấn — KHÔNG phải số quỹ phải thu hồi. Số quỹ chỉ ƯỚC TÍNH khi dòng có cả T_BHTT và THANH_TIEN_BH.
 */
export type LineMoney = { basis: "BH" | "BV" | "UNKNOWN" | null; hospital: number | null; bhyt: number | null; fund: number | null; copay: number | null; patient: number | null; other: number | null };
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER ? v : null);
export const lineMoney = (l: Pick<ReviewLine, "amount" | "amount_basis" | "hospital_amount" | "fund_paid" | "copay" | "patient_paid" | "other_source">): LineMoney => ({ basis: l.amount_basis ?? null, hospital: num(l.hospital_amount) ?? (l.amount_basis === "BV" ? num(l.amount) : null), bhyt: l.amount_basis === "BH" ? num(l.amount) : null, fund: num(l.fund_paid), copay: num(l.copay), patient: num(l.patient_paid), other: num(l.other_source) });

/** Kiểm nhất quán nội tại: T_BHTT + T_BNCCT + T_BNTT + T_NGUONKHAC phải bằng THANH_TIEN_BV (sai số làm tròn ≤ 1 đồng); T_BHTT không vượt THANH_TIEN_BH. Thiếu trường → INCOMPLETE (không kết luận). */
export function moneyConsistency(m: LineMoney): "OK" | "MISMATCH" | "INCOMPLETE" {
  if (m.fund === null) return "INCOMPLETE";
  if (m.bhyt !== null && m.fund > m.bhyt + 1) return "MISMATCH";
  if (m.hospital === null || m.copay === null || m.patient === null) return "INCOMPLETE";
  return Math.abs(m.fund + m.copay + m.patient + (m.other ?? 0) - m.hospital) <= 1 ? "OK" : "MISMATCH";
}

/** Phần quỹ BHYT ước tính của số tiền nghi vấn `amountAtRisk` (tính trên THANH_TIEN_BH): amount × T_BHTT/THANH_TIEN_BH của dòng. null khi thiếu dữ liệu, THANH_TIEN_BH = 0, dòng không nhất quán, hoặc tỷ lệ > 1. */
export function fundEstimate(amountAtRisk: number, m: LineMoney): number | null {
  if (!Number.isFinite(amountAtRisk) || amountAtRisk < 0 || amountAtRisk > Number.MAX_SAFE_INTEGER || m.fund === null || m.bhyt === null || m.bhyt <= 0) return null;
  // Nguồn gốc: chỉ khi `amount` đúng là THANH_TIEN_BH thì T_BHTT/amount mới là tỷ lệ quỹ trên giá BHYT. Cột BV/không rõ → không suy ra.
  if (m.basis !== "BH") return null;
  // Một phát hiện theo dòng không thể vượt toàn bộ giá BHYT của dòng đó.
  if (amountAtRisk > m.bhyt) return null;
  // Chỉ ước tính khi đã kiểm nhất quán ĐẦY ĐỦ (BV, BHTT, BNCCT, BNTT) — thiếu trường (INCOMPLETE) hoặc lệch (MISMATCH) thì không ước tính.
  if (moneyConsistency(m) !== "OK") return null;
  const share = m.fund / m.bhyt;
  if (!Number.isFinite(share) || share < 0 || share > 1) return null;
  const result = Math.round(amountAtRisk * share);
  return Number.isSafeInteger(result) ? result : null;
}

/** Gắn ước tính quỹ BHYT vào mô tả của phát hiện theo dòng (không đổi amount_at_risk). Chỉ ghi khi tính được và khác số tiền nghi vấn. */
export function annotateFund<T extends FindingDraft>(drafts: T[], lines: readonly ReviewLine[]): { drafts: T[]; annotated: number; mismatched: number; incomplete: number } {
  const byId = new Map<string, LineMoney | null>();
  for (const l of lines) { if (!l.line_id) continue; byId.set(l.line_id, byId.has(l.line_id) ? null : lineMoney(l)); }
  let annotated = 0, mismatched = 0, incomplete = 0;
  const out = drafts.map((d) => {
    if (!d.line_id || d.amount_at_risk === null || d.amount_at_risk === undefined) return d;
    const m = byId.get(d.line_id);
    if (!m) return d;
    if (moneyConsistency(m) === "MISMATCH") { mismatched++; return d; }
    if (moneyConsistency(m) === "INCOMPLETE") { incomplete++; return d; }
    const f = fundEstimate(d.amount_at_risk, m);
    if (f === null || f === Math.round(d.amount_at_risk)) return d;
    annotated++;
    return { ...d, description: `${d.description} [Quỹ BHYT ước tính ${f.toLocaleString("vi-VN")} đ = tiền nghi vấn × T_BHTT/THANH_TIEN_BH của dòng; tiền nghi vấn tính trên giá BHYT, chưa phải số thu hồi.]` };
  });
  return { drafts: out, annotated, mismatched, incomplete };
}
