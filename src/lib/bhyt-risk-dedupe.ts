import type { FindingDraft } from "./bhyt-review-engine";

/**
 * Một dòng chi phí vi phạm nhiều quy tắc: số tiền nguy cơ chỉ được tính MỘT lần (mức cao nhất trong các quy tắc),
 * các phát hiện còn lại giữ nguyên nội dung nhưng `amount_at_risk = null` để tổng không bị cộng trùng.
 * Khóa dòng = MA_LK + mã mục + ngày y lệnh. Phát hiện cấp ca (mã mục XML1/XML) không bị ảnh hưởng.
 */
const CASE_LEVEL = /^xml\d*$/i;
export function dedupeLineRisk<T extends Pick<FindingDraft, "case_ref" | "item_code" | "order_date" | "amount_at_risk" | "description">>(drafts: T[]): T[] {
  const keyOf = (d: T) => (CASE_LEVEL.test(d.item_code ?? "") ? null : `${d.case_ref.toLowerCase()}|${(d.item_code ?? "").toLowerCase()}|${d.order_date ?? ""}`);
  const positive = (d: T) => d.amount_at_risk !== null && d.amount_at_risk !== undefined && d.amount_at_risk > 0;
  const best = new Map<string, { i: number; amount: number }>();
  drafts.forEach((d, i) => {
    const k = keyOf(d); if (!k || !positive(d)) return;
    const cur = best.get(k); if (!cur || d.amount_at_risk! > cur.amount) best.set(k, { i, amount: d.amount_at_risk! });
  });
  return drafts.map((d, i) => {
    const k = keyOf(d); const b = k ? best.get(k) : undefined;
    if (!b || b.i === i || !positive(d)) return d;
    return { ...d, amount_at_risk: null, description: `${d.description} (Số tiền nguy cơ của dòng này đã được tính ở quy tắc khác trên cùng dòng chi phí; không cộng trùng.)` };
  });
}
