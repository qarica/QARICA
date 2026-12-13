import type { FindingDraft } from "./bhyt-review-engine";

/**
 * Tổng hợp tiền nguy cơ KHÔNG sửa số liệu gốc của từng phát hiện.
 *  - by_rule: số tiền theo từng quy tắc (giữ nguyên giá trị gốc, cộng thẳng).
 *  - sum_all: cộng mọi phát hiện (CÓ THỂ đếm trùng khi nhiều quy tắc cùng tác động một dòng chi phí).
 *  - lower_bound: mỗi dòng chi phí chỉ tính khoản lớn nhất (cận dưới của tổng không trùng, chỉ đúng nếu các khoản chồng lấn hoàn toàn).
 *  - undetermined: số phát hiện CHƯA xác định được tiền (amount null: thiếu giá/tỷ lệ/số lượng/tham chiếu).
 *  - overlap_lines: số dòng chi phí bị ≥2 quy tắc có tiền cùng tác động. >0 ⇒ KHÔNG có con số "tổng không trùng chắc chắn": `exact` = false.
 * Khóa dòng = MA_LK + mã mục + ngày y lệnh (nguồn chưa gắn mã dòng ổn định vào từng phát hiện → có thể gộp hai dòng cùng mã/ngày; chỉ ảnh hưởng cận dưới).
 * Phát hiện cấp ca (mã mục XML*) không thuộc dòng chi phí nào nên không tham gia chồng lấn.
 */
export type RiskAggregate = { by_rule: Record<string, { count: number; amount: number }>; sum_all: number; lower_bound: number; undetermined: number; overlap_lines: number; exact: boolean };
const CASE_LEVEL = /^xml\d*$/i;
export function aggregateRisk(drafts: readonly Pick<FindingDraft, "case_ref" | "item_code" | "order_date" | "rule_code" | "amount_at_risk">[]): RiskAggregate {
  const by_rule: RiskAggregate["by_rule"] = {};
  const lines = new Map<string, { max: number; rules: Set<string> }>();
  let sum_all = 0, undetermined = 0, caseLevelSum = 0;
  for (const d of drafts) {
    const e = (by_rule[d.rule_code] ??= { count: 0, amount: 0 });
    e.count++;
    const a = d.amount_at_risk;
    if (a === null || a === undefined || !Number.isFinite(a)) { undetermined++; continue; }
    if (a <= 0) continue;
    e.amount += a; sum_all += a;
    if (CASE_LEVEL.test(d.item_code ?? "")) { caseLevelSum += a; continue; }
    const k = `${d.case_ref.toLowerCase()}|${(d.item_code ?? "").toLowerCase()}|${d.order_date ?? ""}`;
    const cur = lines.get(k) ?? { max: 0, rules: new Set<string>() };
    cur.max = Math.max(cur.max, a); cur.rules.add(d.rule_code); lines.set(k, cur);
  }
  let lower_bound = caseLevelSum, overlap_lines = 0;
  for (const v of lines.values()) { lower_bound += v.max; if (v.rules.size > 1) overlap_lines++; }
  return { by_rule, sum_all, lower_bound, undetermined, overlap_lines, exact: overlap_lines === 0 && undetermined === 0 };
}
