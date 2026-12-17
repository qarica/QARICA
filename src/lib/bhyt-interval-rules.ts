import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { lineAge } from "./bhyt-lab-drug-rules";
import { visitKind } from "./bhyt-data-quality";

// Quy tắc "khoảng cách giữa các lần" (chuyên đề loại KC) chạy theo dữ liệu: thư viện chuyên đề của tổ chức cho biết mã chi phí nào và khoảng tối thiểu bao nhiêu ngày.
// Nối các lần khám bằng mã người bệnh (mã nội bộ HIS, để dò lại trên HIS), không bằng mã liên kết vì mỗi đợt có một mã liên kết riêng.
export type IntervalTopic = { code: string | null; name: string; cost_codes: string[]; min_interval_days: number | null; error_type?: string | null };

export const INTERVAL_RULE_PREFIX = "INTERVAL_";
export const intervalRuleCode = (t: IntervalTopic) => `${INTERVAL_RULE_PREFIX}${(t.code ?? t.name).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40)}`;
/** Họ quy tắc khoảng cách liên hồ sơ (khóa = mã người bệnh, phải thấy toàn file): INTERVAL_* (chuyên đề/built-in), LAB_INTERVAL_* và CDHA_INTERVAL_* (thư viện quy tắc). */
/** Quy tắc đơn lẻ cần thấy mọi hồ sơ của một người bệnh (khóa = mã người bệnh) nên chạy ở họ cross `interval`. */
export const CROSS_PATIENT_SINGLE_RULES: readonly string[] = ["LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "DVKT_JOINT_INJECTION_OVER_CASE_CAP"];
export const isIntervalRule = (code: string) => CROSS_PATIENT_SINGLE_RULES.includes(code) || code.startsWith(INTERVAL_RULE_PREFIX) || code.startsWith("LAB_INTERVAL_") || code.startsWith("CDHA_INTERVAL_");


/**
 * Khoảng cách giữa các đợt theo ĐÚNG văn bản (VBHN 17/VBHN-BYT, Danh mục 2, trang 35–36 của bản PDF; bản gốc đã đọc; sửa đổi bởi TT 39/2024/TT-BYT hiệu lực 01/01/2025):
 * KHÔNG quy đổi tháng thành ngày — tháng LỊCH (ngày n tháng m + k tháng; cuối tháng thì lùi về ngày cuối tháng đích), ngày thì tính số ngày.
 * Chỉ kích hoạt cho chuyên đề có mã kỹ thuật chuẩn trong `codes` (mã kỹ thuật chuẩn, KHÔNG phải mã HIS).
 */
export type CalendarSpec = {
  name: string; codes: string[]; clause: string; page: number; url: string;
  /** Phạm vi áp dụng khoảng cách: "ALL" mọi lượt; "OUTPATIENT" chỉ ngoại trú (nội trú: 01 lần/lượt KCB, không có khoảng cách giữa các lượt). */
  scope: "ALL" | "OUTPATIENT";
  /** Số đơn vị tối thiểu theo tuổi (năm tròn tại ngày y lệnh): trả về null nếu không xác định được ngưỡng khi thiếu tuổi. */
  gap: (ageYears: number | null) => { unit: "day" | "month"; n: number } | { unit: "day" | "month"; n: number; lowerBoundOnly: true };
};
const VBHN17_URL = "https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf";
export const CALENDAR_SPECS: CalendarSpec[] = [
  { name: "Nẹp dạng khớp háng SWASH", codes: ["17.0143.0241"], clause: "Danh mục 2, mục 20 điểm b (nẹp dạng khớp háng SWASH — điều trị ngoại trú: mỗi đợt cách nhau tối thiểu 10 ngày; điểm a nội trú: 01 lần/lượt KCB)", page: 35, url: VBHN17_URL, scope: "OUTPATIENT", gap: () => ({ unit: "day", n: 10 }) },
  { name: "Áo nẹp chỉnh hình TLSO", codes: ["17.0147.0241"], clause: "Danh mục 2, mục 21 (áo nẹp TLSO: 01 lần/đợt, mỗi đợt cách nhau tối thiểu 3 tháng nếu dưới 18 tuổi, 6 tháng nếu từ đủ 18 tuổi)", page: 35, url: VBHN17_URL, scope: "ALL", gap: (a) => a === null ? { unit: "month", n: 3, lowerBoundOnly: true } : { unit: "month", n: a < 18 ? 3 : 6 } },
  { name: "Áo nẹp chỉnh hình LSO", codes: ["17.0148.0241"], clause: "Danh mục 2, mục 22 (áo nẹp LSO: 01 lần/đợt, mỗi đợt cách nhau tối thiểu 3 tháng nếu dưới 18 tuổi, 6 tháng nếu từ đủ 18 tuổi)", page: 35, url: VBHN17_URL, scope: "ALL", gap: (a) => a === null ? { unit: "month", n: 3, lowerBoundOnly: true } : { unit: "month", n: a < 18 ? 3 : 6 } },
  { name: "Nẹp cổ bàn tay WHO", codes: ["17.0149.0241"], clause: "Danh mục 2, mục 23 (nẹp cổ bàn tay WHO: 01 lần/lượt KCB, mỗi đợt cách nhau tối thiểu 10 ngày)", page: 35, url: VBHN17_URL, scope: "ALL", gap: () => ({ unit: "day", n: 10 }) },
];
/**
 * Cấu hình khoảng cách tích hợp sẵn (thư viện QUY TẮC, trong mã): chạy độc lập với thư viện chuyên đề — không cần chuyên đề tương ứng và không bị ảnh hưởng nếu chuyên đề bị đổi/xóa.
 * Chuyên đề trong cơ sở dữ liệu mang cùng mã kỹ thuật được hấp thụ (không chạy trùng); chuyên đề chỉ có `min_interval_days` vẫn chạy như cũ (tương thích).
 */
const builtInTopics = (): IntervalTopic[] => CALENDAR_SPECS.map((s) => ({ code: s.codes[0], name: s.name, cost_codes: [...s.codes], min_interval_days: null }));
export const withBuiltInIntervals = (topics: IntervalTopic[]): IntervalTopic[] => [...topics.filter((t) => !specOf(t)), ...builtInTopics()];
const specOf = (t: IntervalTopic) => CALENDAR_SPECS.find((s) => t.cost_codes.some((c) => s.codes.includes(c)));
/** Cộng k tháng LỊCH; ngày không tồn tại ở tháng đích (31/01 + 1 tháng) lùi về ngày cuối tháng. */
export function addCalendarMonths(iso: string, k: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const t = m - 1 + k; const yy = y + Math.floor(t / 12), mm = ((t % 12) + 12) % 12;
  const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  return `${yy}-${String(mm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const dayNum = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const activeTopics = (topics: IntervalTopic[]) => withBuiltInIntervals(topics).filter((t) => t.error_type !== "CN" && t.cost_codes.length && ((t.min_interval_days && t.min_interval_days > 0) || specOf(t)));

/** Mã kỹ thuật (chữ thường) của mọi chuyên đề có cấu hình khoảng cách (ngày hoặc tháng lịch): máy chủ dùng để lập khóa phân vùng theo người bệnh. */
export const intervalCostCodes = (topics: IntervalTopic[]): Set<string> => new Set(activeTopics(topics).flatMap((t) => t.cost_codes.map((c) => c.toLowerCase())));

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
    const sp0 = specOf(t); const undetermined = new Set<ReviewLine>();
    for (const l of lines) if (codes.has(l.item_code.toLowerCase())) { if (!l.patient_code || !l.order_date || !ISO_DAY.test(l.order_date)) R.noData(RC, "Thiếu mã người bệnh hoặc ngày y lệnh"); else if (!sp0) R.ok(RC); }
    // Nối liên hồ sơ CHỈ bằng mã người bệnh; thiếu mã người bệnh hoặc ngày y lệnh thì dòng không được ghép.
    const byPatient = new Map<string, Map<string, ReviewLine[]>>();
    for (const l of lines) {
      if (!l.patient_code || !l.order_date || !ISO_DAY.test(l.order_date) || !codes.has(l.item_code.toLowerCase())) continue;
      const pk = l.patient_code.toLowerCase(), ck = l.case_ref.toLowerCase();
      const cases = byPatient.get(pk) ?? new Map<string, ReviewLine[]>();
      cases.set(ck, [...(cases.get(ck) ?? []), l]); byPatient.set(pk, cases);
    }
    const sp = sp0; const reasonsSpec = new Set<string>();
    if (sp) {
      for (const cases of byPatient.values()) {
        const eps = [...cases.values()].map((ls) => { const so = [...ls].sort((a, b) => a.order_date!.slice(0, 10).localeCompare(b.order_date!.slice(0, 10))); return { first: so[0], last: so[so.length - 1] }; })
          .sort((a, b) => a.first.order_date!.slice(0, 10).localeCompare(b.first.order_date!.slice(0, 10)));
        for (let i = 1; i < eps.length; i++) {
          const cur = eps[i].first, prev = eps[i - 1].last;
          const pd = prev.order_date!.slice(0, 10), cd = cur.order_date!.slice(0, 10);
          if (cd <= pd) continue; // cùng ngày/gối ngày: không phải hai đợt khác nhau theo ngày
          if (sp.scope === "OUTPATIENT") {
            const kc = visitKind(cur.visit_type), kp = visitKind(prev.visit_type);
            if (kc === "INPATIENT" || kc === "DAY_INPATIENT" || kp === "INPATIENT" || kp === "DAY_INPATIENT") continue; // nội trú: không có khoảng cách giữa các lượt (điểm a)
            if (kc !== "OUTPATIENT" || kp !== "OUTPATIENT") { undetermined.add(cur); reasonsSpec.add("Không xác định được ngoại trú/nội trú (MA_LOAI_KCB) của hai đợt"); continue; }
          }
          const age = lineAge(cur);
          const g = sp.gap(age);
          const earliest = g.unit === "month" ? addCalendarMonths(pd, g.n) : new Date(Date.parse(`${pd}T00:00:00Z`) + g.n * 86_400_000).toISOString().slice(0, 10);
          if (cd >= earliest) {
            // đủ khoảng cách theo ngưỡng thấp nhất; nếu chưa biết tuổi mà ngưỡng thật có thể là 6 tháng → không kết luận
            if ("lowerBoundOnly" in g && addCalendarMonths(pd, 6) > cd) { undetermined.add(cur); reasonsSpec.add("Thiếu ngày sinh/tuổi: ngưỡng 3 hay 6 tháng chưa xác định"); }
            continue;
          }
          const unitTxt = g.unit === "month" ? `${g.n} tháng lịch` : `${g.n} ngày`;
          out.push({ line_id: cur.line_id ?? null, case_ref: cur.case_ref, patient_code: cur.patient_code, department: cur.department, rule_code: RC, issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: cur.item_code, item_name: cur.item_name,
            description: `Chuyên đề "${t.name}": đợt ngày ${cd} (ca ${cur.case_ref}) cách đợt trước ngày ${pd} (ca ${prev.case_ref}) chưa đủ ${unitTxt}${"lowerBoundOnly" in g ? " (chưa biết tuổi: đây là ngưỡng tối thiểu theo mọi lứa tuổi)" : ""}; sớm nhất hợp lệ ${earliest}. Căn cứ: VBHN 17/VBHN-BYT ${sp.clause}, trang ${sp.page} (${sp.url}). Cảnh báo cần đối chiếu, chưa xác định tiền.`,
            amount_at_risk: null } as FindingDraft);
        }
      }
      for (const l of lines) if (codes.has(l.item_code.toLowerCase()) && l.patient_code && l.order_date && ISO_DAY.test(l.order_date)) { if (undetermined.has(l)) R.noData(RC, [...reasonsSpec][0] ?? "Thiếu dữ liệu"); else R.ok(RC); }
      continue;
    }
    for (const cases of byPatient.values()) {
      // Mỗi hồ sơ là một đợt: so ngày đầu của đợt sau với ngày CUỐI của đợt liền trước (không chỉ dòng đầu của đợt trước).
      const eps = [...cases.values()].map((ls) => { const s = [...ls].sort((a, b) => a.order_date!.slice(0, 10).localeCompare(b.order_date!.slice(0, 10))); return { first: s[0], lastDay: dayNum(s[s.length - 1].order_date!) }; })
        .sort((a, b) => a.first.order_date!.slice(0, 10).localeCompare(b.first.order_date!.slice(0, 10)));
      for (let i = 1; i < eps.length; i++) {
        const l = eps[i].first, prev = eps[i - 1];
        const gap = dayNum(l.order_date!) - prev.lastDay;
        if (gap > 0 && gap < t.min_interval_days!) {
          out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code, department: l.department, rule_code: intervalRuleCode(t), issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null, // ngưỡng do tổ chức khai báo (thông báo giám định), chưa xác minh văn bản gốc → chỉ cảnh báo đối chiếu, không gắn tiền
            description: `Chuyên đề ${t.code ? `${t.code} ` : ""}"${t.name}": lần này cách lần trước (${prev.first.order_date}, ca ${prev.first.case_ref}) ${gap} ngày, ngắn hơn tối thiểu ${t.min_interval_days} ngày (ngưỡng theo cấu hình chuyên đề của tổ chức — cần đối chiếu căn cứ).` });
        }
      }
    }
  }
  return out;
}
