import type { FindingDraft } from "./bhyt-review-engine";

/**
 * Tổng hợp tiền nguy cơ KHÔNG sửa số liệu gốc của từng phát hiện.
 *  - by_rule: số tiền theo từng quy tắc (giữ nguyên giá trị gốc, cộng thẳng).
 *  - sum_all: cộng mọi phát hiện (CÓ THỂ đếm trùng khi nhiều quy tắc cùng tác động một dòng chi phí).
 *  - lower_bound: mỗi dòng chi phí chỉ tính khoản lớn nhất (cận dưới của tổng không trùng, chỉ đúng nếu các khoản chồng lấn hoàn toàn).
 *  - undetermined: số phát hiện CHƯA xác định được tiền (amount null: thiếu giá/tỷ lệ/số lượng/tham chiếu).
 *  - overlap_lines: số dòng chi phí bị ≥2 phát hiện có tiền cùng tác động. >0 ⇒ KHÔNG có con số "tổng không trùng chắc chắn": `exact` = false.
 * Khóa dòng = line_id (định danh dòng nguồn ổn định). Chỉ khi phát hiện KHÔNG có line_id (nguồn cũ) mới dùng MA_LK + mã mục + ngày (có thể gộp nhầm hai dòng độc lập → chỉ làm cận dưới thấp đi, không làm tăng).
 *  - independent_amount: tiền của các dòng chỉ có MỘT phát hiện tác động (khoản độc lập). overlap_amount_max / overlap_amount_sum: các dòng bị ≥2 phát hiện tác động (khoản chồng lấn): giá trị lớn nhất / tổng thô.
 * Phát hiện cấp ca (mã mục XML*) không thuộc dòng chi phí nào nên không tham gia chồng lấn.
 */
export type RiskAggregate = { by_rule: Record<string, { count: number; amount: number }>; sum_all: number; lower_bound: number; undetermined: number; overlap_lines: number; independent_amount: number; overlap_amount_max: number; overlap_amount_sum: number; exact: boolean };
const CASE_LEVEL = /^xml\d*$/i;
export function aggregateRisk(drafts: readonly Pick<FindingDraft, "line_id" | "case_ref" | "item_code" | "order_date" | "rule_code" | "amount_at_risk">[]): RiskAggregate {
  const by_rule: RiskAggregate["by_rule"] = {};
  const lines = new Map<string, { max: number; sum: number; count: number }>();
  let sum_all = 0, undetermined = 0, caseLevelSum = 0;
  for (const d of drafts) {
    const e = (by_rule[d.rule_code] ??= { count: 0, amount: 0 });
    e.count++;
    const a = d.amount_at_risk;
    if (a === null || a === undefined || !Number.isFinite(a)) { undetermined++; continue; }
    if (a < 0) { undetermined++; continue; }
    if (a === 0) continue;
    e.amount += a; sum_all += a;
    if (CASE_LEVEL.test(d.item_code ?? "")) { caseLevelSum += a; continue; }
    const k = d.line_id ? `L:${d.line_id}` : `${d.case_ref.toLowerCase()}|${(d.item_code ?? "").toLowerCase()}|${d.order_date ?? ""}`;
    const cur = lines.get(k) ?? { max: 0, sum: 0, count: 0 };
    cur.max = Math.max(cur.max, a); cur.sum += a; cur.count++; lines.set(k, cur);
  }
  let lower_bound = caseLevelSum, overlap_lines = 0, independent_amount = caseLevelSum, overlap_amount_max = 0, overlap_amount_sum = 0;
  for (const v of lines.values()) { lower_bound += v.max; if (v.count > 1) { overlap_lines++; overlap_amount_max += v.max; overlap_amount_sum += v.sum; } else independent_amount += v.sum; }
  return { by_rule, sum_all, lower_bound, undetermined, overlap_lines, independent_amount, overlap_amount_max, overlap_amount_sum, exact: overlap_lines === 0 && undetermined === 0 };
}
