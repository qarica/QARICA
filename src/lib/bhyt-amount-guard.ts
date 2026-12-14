import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

/**
 * Rào chắn số tiền nguy cơ (không bao giờ khai quá thực tế):
 *  - NaN/Infinity/âm → null (chưa xác định), không đổi thành 0 để không giả vờ "không rủi ro".
 *  - Phát hiện gắn với một dòng chi phí (line_id) không được vượt thành tiền của chính dòng đó: số tiền bị cắt về thành tiền dòng
 *    và ghi chú vào mô tả để người rà soát thấy (không cắt âm thầm).
 * Quy tắc cấp ca (không có dòng nguồn) giữ nguyên.
 */
export function guardAmounts<T extends FindingDraft>(drafts: T[], lines: readonly Pick<ReviewLine, "line_id" | "amount">[]): { drafts: T[]; clamped: number; invalid: number } {
  const byId = new Map<string, number>();
  for (const l of lines) if (l.line_id && typeof l.amount === "number" && Number.isFinite(l.amount) && l.amount >= 0) byId.set(l.line_id, l.amount);
  let clamped = 0, invalid = 0;
  const out = drafts.map((d) => {
    const a = d.amount_at_risk;
    if (a === null || a === undefined) return d;
    if (!Number.isFinite(a) || a < 0) { invalid++; return { ...d, amount_at_risk: null }; }
    const cap = d.line_id ? byId.get(d.line_id) : undefined;
    if (cap !== undefined && a > cap + 0.5) { clamped++; return { ...d, amount_at_risk: cap, description: `${d.description} [Số tiền nguy cơ đã được giới hạn bằng thành tiền của dòng chi phí.]` }; }
    return d;
  });
  return { drafts: out, clamped, invalid };
}
