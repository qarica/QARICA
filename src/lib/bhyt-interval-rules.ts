import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Quy tắc "khoảng cách giữa các lần" (chuyên đề loại KC) chạy theo dữ liệu: thư viện chuyên đề của tổ chức cho biết mã chi phí nào và khoảng tối thiểu bao nhiêu ngày.
// Nối các lần khám bằng mã người bệnh (mã nội bộ HIS, để dò lại trên HIS), không bằng mã liên kết vì mỗi đợt có một mã liên kết riêng.
export type IntervalTopic = { code: string | null; name: string; cost_codes: string[]; min_interval_days: number | null; error_type?: string | null };

export const INTERVAL_RULE_PREFIX = "INTERVAL_";
export const intervalRuleCode = (t: IntervalTopic) => `${INTERVAL_RULE_PREFIX}${(t.code ?? t.name).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40)}`;
export const isIntervalRule = (code: string) => code.startsWith(INTERVAL_RULE_PREFIX);

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const dayNum = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const lineAmount = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);
const activeTopics = (topics: IntervalTopic[]) => topics.filter((t) => t.error_type !== "CN" && t.min_interval_days && t.min_interval_days > 0 && t.cost_codes.length);

/**
 * Số hồ sơ (MA_LK) có dòng thuộc mã chuyên đề khoảng cách nhưng KHÔNG đánh giá được: thiếu mã người bệnh (không nối liên hồ sơ bằng MA_LK)
 * hoặc thiếu/sai ngày y lệnh. Dùng để báo "không đủ dữ liệu" thay vì coi như đã kiểm tra đạt.
 */
export function countIntervalUnassessable(lines: ReviewLine[], topics: IntervalTopic[]): number {
  const codes = new Set(activeTopics(topics).flatMap((t) => t.cost_codes.map((c) => c.toLowerCase())));
  const cases = new Set<string>();
  for (const l of lines) if (codes.has(l.item_code.toLowerCase()) && (!l.patient_code || !l.order_date || !ISO_DAY.test(l.order_date))) cases.add(l.case_ref.toLowerCase());
  return cases.size;
}

export function runIntervalChecks(lines: ReviewLine[], topics: IntervalTopic[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  const out: FindingDraft[] = [];
  const active = activeTopics(topics);
  if (!active.length) return out;
  for (const t of active) {
    const codes = new Set(t.cost_codes.map((c) => c.toLowerCase()));
    const RC = intervalRuleCode(t); R.ran(RC);
    for (const l of lines) if (codes.has(l.item_code.toLowerCase())) { if (!l.patient_code || !l.order_date || !ISO_DAY.test(l.order_date)) R.noData(RC, "Thiếu mã người bệnh hoặc ngày y lệnh"); else R.ok(RC); }
    // Nối liên hồ sơ CHỈ bằng mã người bệnh; thiếu mã người bệnh hoặc ngày y lệnh thì dòng không được ghép.
    const byPatient = new Map<string, Map<string, ReviewLine[]>>();
    for (const l of lines) {
      if (!l.patient_code || !l.order_date || !ISO_DAY.test(l.order_date) || !codes.has(l.item_code.toLowerCase())) continue;
      const pk = l.patient_code.toLowerCase(), ck = l.case_ref.toLowerCase();
      const cases = byPatient.get(pk) ?? new Map<string, ReviewLine[]>();
      cases.set(ck, [...(cases.get(ck) ?? []), l]); byPatient.set(pk, cases);
    }
    for (const cases of byPatient.values()) {
      // Mỗi hồ sơ là một đợt: so ngày đầu của đợt sau với ngày CUỐI của đợt liền trước (không chỉ dòng đầu của đợt trước).
      const eps = [...cases.values()].map((ls) => { const s = [...ls].sort((a, b) => a.order_date!.slice(0, 10).localeCompare(b.order_date!.slice(0, 10))); return { first: s[0], lastDay: dayNum(s[s.length - 1].order_date!) }; })
        .sort((a, b) => a.first.order_date!.slice(0, 10).localeCompare(b.first.order_date!.slice(0, 10)));
      for (let i = 1; i < eps.length; i++) {
        const l = eps[i].first, prev = eps[i - 1];
        const gap = dayNum(l.order_date!) - prev.lastDay;
        if (gap > 0 && gap < t.min_interval_days!) {
          out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code, department: l.department, rule_code: intervalRuleCode(t), issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: lineAmount(l),
            description: `Chuyên đề ${t.code ? `${t.code} ` : ""}"${t.name}": lần này cách lần trước (${prev.first.order_date}, ca ${prev.first.case_ref}) ${gap} ngày, ngắn hơn tối thiểu ${t.min_interval_days} ngày (ngưỡng theo cấu hình chuyên đề của tổ chức — cần đối chiếu căn cứ).` });
        }
      }
    }
  }
  return out;
}
