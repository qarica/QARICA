import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { CROSS_PATIENT_RULES } from "./bhyt-coverage";

/**
 * Rào chắn số tiền nguy cơ — CHỈ làm số tiền bớt khẳng định hơn, không bao giờ làm tăng hoặc "sửa" công thức:
 *  - NaN/Infinity/âm/vượt giới hạn số an toàn → null (chưa xác định), không đổi thành 0.
 *  - Phát hiện gắn với MỘT dòng chi phí (line_id có trong dữ liệu) mà tiền > thành tiền dòng đó → null + ghi lý do, vì không thể kết luận tiền
 *    vượt thành tiền dòng: hoặc công thức sai, hoặc phát hiện liên quan nhiều dòng mà dòng neo chỉ đại diện. KHÔNG cắt về thành tiền dòng neo
 *    (cắt sẽ che công thức sai/biến số khác thành một con số trông hợp lý). Số lần xảy ra được trả về để rà công thức theo quy tắc.
 *  - line_id có nhưng không tìm thấy dòng nguồn (hoặc dòng nguồn thiếu thành tiền) → KHÔNG xác minh được trần → giữ nguyên chỉ khi quy tắc là quy tắc
 *    liên người bệnh/nhiều dòng; quy tắc theo dòng thì null.
 *  - Quy tắc liên người bệnh/nhiều dòng (CROSS_PATIENT_RULES) và phát hiện cấp ca (không line_id) không bị giới hạn bởi một dòng neo.
 * Ngưỡng: > thành tiền + 0,5 đồng (sai số làm tròn).
 */
export type GuardResult<T> = { drafts: T[]; exceeded: number; unverifiable: number; invalid: number; nonFeeForService: number; byRule: Record<string, number> };
const NOTE_EXCEED = "Tiền nguy cơ chưa xác định: số tính được vượt thành tiền của dòng chi phí nguồn — cần rà công thức hoặc phát hiện liên quan nhiều dòng.";
const NOTE_PTTT = "Tiền nguy cơ chưa xác định: dòng chi phí không thanh toán theo phí dịch vụ (MA_PTTT khác 1: định suất/DRG/…), công thức theo thành tiền không áp dụng.";
const NOTE_NOSRC = "Tiền nguy cơ chưa xác định: không tìm thấy thành tiền của dòng chi phí nguồn để đối chiếu.";
export function guardAmounts<T extends FindingDraft>(drafts: T[], lines: readonly Pick<ReviewLine, "line_id" | "amount" | "pay_method">[]): GuardResult<T> {
  const byId = new Map<string, number | null>();
  const dup = new Set<string>();
  const nonFfs = new Set<string>();
  for (const l of lines) {
    if (!l.line_id) continue;
    if (byId.has(l.line_id)) dup.add(l.line_id);
    if (l.pay_method && l.pay_method !== "1") nonFfs.add(l.line_id);
    byId.set(l.line_id, typeof l.amount === "number" && Number.isFinite(l.amount) && l.amount >= 0 && l.amount <= Number.MAX_SAFE_INTEGER ? l.amount : null);
  }
  const res: GuardResult<T> = { drafts: [], exceeded: 0, unverifiable: 0, invalid: 0, nonFeeForService: 0, byRule: {} };
  const bump = (r: string) => { res.byRule[r] = (res.byRule[r] ?? 0) + 1; };
  res.drafts = drafts.map((d) => {
    const a = d.amount_at_risk;
    if (a === null || a === undefined) return d;
    if (!Number.isFinite(a) || a < 0 || a > Number.MAX_SAFE_INTEGER) { res.invalid++; bump(d.rule_code); return { ...d, amount_at_risk: null, description: `${d.description} [${"Tiền nguy cơ không hợp lệ nên chưa xác định."}]` }; }
    if (!d.line_id || (CROSS_PATIENT_RULES as readonly string[]).includes(d.rule_code)) return d;
    if (nonFfs.has(d.line_id)) { res.nonFeeForService++; bump(d.rule_code); return { ...d, amount_at_risk: null, description: `${d.description} [${NOTE_PTTT}]` }; }
    const cap = byId.get(d.line_id);
    if (cap === undefined || cap === null || dup.has(d.line_id)) { res.unverifiable++; bump(d.rule_code); return { ...d, amount_at_risk: null, description: `${d.description} [${NOTE_NOSRC}]` }; }
    if (a > cap + 0.5) { res.exceeded++; bump(d.rule_code); return { ...d, amount_at_risk: null, description: `${d.description} [${NOTE_EXCEED}]` }; }
    return d;
  });
  return res;
}
