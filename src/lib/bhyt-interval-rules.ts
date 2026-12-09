import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Quy tắc "khoảng cách giữa các lần" (chuyên đề loại KC) chạy theo dữ liệu: thư viện chuyên đề của tổ chức cho biết mã chi phí nào và khoảng tối thiểu bao nhiêu ngày.
// Nối các lần khám bằng mã người bệnh (mã nội bộ HIS, để dò lại trên HIS), không bằng mã liên kết vì mỗi đợt có một mã liên kết riêng.
export type IntervalTopic = { code: string | null; name: string; cost_codes: string[]; min_interval_days: number | null; error_type?: string | null };

export const INTERVAL_RULE_PREFIX = "INTERVAL_";
export const intervalRuleCode = (t: IntervalTopic) => `${INTERVAL_RULE_PREFIX}${(t.code ?? t.name).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40)}`;
export const isIntervalRule = (code: string) => code.startsWith(INTERVAL_RULE_PREFIX);

const dayNum = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const lineAmount = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);

export function runIntervalChecks(lines: ReviewLine[], topics: IntervalTopic[]): FindingDraft[] {
  const out: FindingDraft[] = [];
  const active = topics.filter((t) => t.error_type !== "CN" && t.min_interval_days && t.min_interval_days > 0 && t.cost_codes.length);
  if (!active.length) return out;
  for (const t of active) {
    const codes = new Set(t.cost_codes.map((c) => c.toLowerCase()));
    const byPatient = new Map<string, ReviewLine[]>();
    for (const l of lines) {
      if (!l.patient_code || !l.order_date || !codes.has(l.item_code.toLowerCase())) continue;
      const k = l.patient_code.toLowerCase();
      byPatient.set(k, [...(byPatient.get(k) ?? []), l]);
    }
    for (const group of byPatient.values()) {
      group.sort((a, b) => (a.order_date! < b.order_date! ? -1 : a.order_date! > b.order_date! ? 1 : 0));
      let last: ReviewLine | null = null;
      for (const l of group) {
        if (last && last.case_ref.toLowerCase() !== l.case_ref.toLowerCase()) {
          const gap = dayNum(l.order_date!) - dayNum(last.order_date!);
          if (gap > 0 && gap < t.min_interval_days!) {
            out.push({ case_ref: l.case_ref, patient_code: l.patient_code, department: l.department, rule_code: intervalRuleCode(t), issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: lineAmount(l),
              description: `Chuyên đề ${t.code ? `${t.code} ` : ""}"${t.name}": lần này cách lần trước (${last.order_date}, ca ${last.case_ref}) ${gap} ngày, ngắn hơn tối thiểu ${t.min_interval_days} ngày.` });
          }
        }
        if (!last || last.case_ref.toLowerCase() !== l.case_ref.toLowerCase()) last = l;
      }
    }
  }
  return out;
}
