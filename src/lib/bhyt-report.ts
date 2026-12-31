// Báo cáo kết quả rà soát BHYT: đếm theo "kết cục" của từng ca và tỷ lệ cảnh báo phải sửa/bị xuất toán theo quy tắc.
// Không chứa dữ liệu theo bệnh viện nào. Chỉ tính từ trạng thái đã ghi trong sổ.

export const AUTO_CLOSE_NOTE_PREFIX = "Tự đóng khi đồng bộ";
/** Số ca đã có kết luận tối thiểu của một quy tắc trước khi hiện tỷ lệ (ít hơn thì chỉ báo "chưa đủ mẫu"). */
export const MIN_SAMPLE = 10;

export const OUTCOMES = ["OPEN", "EXPLAINED", "CORRECTED", "REJECTED", "AUTO_CLOSED", "CLOSED_OTHER"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const OUTCOME_LABEL: Record<Outcome, string> = {
  OPEN: "Còn mở (chưa xử lý)",
  EXPLAINED: "Đã giải trình",
  CORRECTED: "Đã sửa trước khi gửi (tránh được)",
  REJECTED: "Bị xuất toán",
  AUTO_CLOSED: "Tự đóng do danh mục đã cập nhật (cảnh báo không còn đúng)",
  CLOSED_OTHER: "Đã đóng, không rõ kết cục",
};

export function outcomeOf(status: string, note: string | null | undefined, outcomeStatus?: string | null): Outcome {
  if (status === "CLOSED") {
    if ((note ?? "").startsWith(AUTO_CLOSE_NOTE_PREFIX)) return "AUTO_CLOSED";
    // Ca đã đóng vẫn giữ kết cục đã ghi trước khi đóng.
    if (outcomeStatus === "CORRECTED" || outcomeStatus === "REJECTED" || outcomeStatus === "EXPLAINED") return outcomeStatus;
    return "CLOSED_OTHER";
  }
  if (status === "EXPLAINED" || status === "CORRECTED" || status === "REJECTED") return status;
  return "OPEN";
}

export type ReportRow = { case_ref?: string; status: string; resolution_note: string | null; outcome_status?: string | null; amount_at_risk: number | null; rule_code: string | null; department_id: string | null; refund_decision?: string | null; batch_approved?: boolean };
/**
 * Kết cục dùng cho báo cáo. Luồng xuất toán 18/12/2026: lô chính thức ĐÃ DUYỆT thì theo lựa chọn từng dòng (Đồng ý = bị xuất toán,
 * Không đồng ý = BHXH chấp nhận giải trình); cảnh báo dữ liệu (DQ_*) không thuộc luồng xuất toán. Còn lại theo trạng thái như trước.
 */
export function reportOutcome(r: ReportRow): Outcome {
  if (r.batch_approved && !(r.rule_code ?? "").startsWith("DQ_")) {
    if (r.refund_decision === "AGREE") return "REJECTED";
    if (r.refund_decision === "DISAGREE") return "EXPLAINED";
  }
  return outcomeOf(r.status, r.resolution_note, r.outcome_status);
}
type Cell = { count: number; amount: number };
export type Breakdown = { key: string | null; total: Cell; outcomes: Record<Outcome, Cell>; confirmed: number; reviewed: number; rate: number | null };
const emptyOutcomes = () => Object.fromEntries(OUTCOMES.map((o) => [o, { count: 0, amount: 0 }])) as Record<Outcome, Cell>;

/** Tỷ lệ phải sửa hoặc bị xuất toán = (đã sửa + xuất toán) / (đã sửa + xuất toán + đã giải trình). Ca chưa xử lý, tự đóng và đóng không rõ kết cục không nằm trong mẫu. */
function finish(key: string | null, outcomes: Record<Outcome, Cell>): Breakdown {
  const total = OUTCOMES.reduce((a, o) => ({ count: a.count + outcomes[o].count, amount: a.amount + outcomes[o].amount }), { count: 0, amount: 0 });
  const confirmed = outcomes.CORRECTED.count + outcomes.REJECTED.count;
  const reviewed = confirmed + outcomes.EXPLAINED.count;
  return { key, total, outcomes, confirmed, reviewed, rate: reviewed >= MIN_SAMPLE ? confirmed / reviewed : null };
}

export function buildReport(rows: ReportRow[]) {
  const all = emptyOutcomes();
  const byRule = new Map<string, Record<Outcome, Cell>>();
  const byDept = new Map<string, Record<Outcome, Cell>>();
  for (const r of rows) {
    const o = reportOutcome(r); const amt = r.amount_at_risk ?? 0;
    for (const [map, k] of [[byRule, r.rule_code ?? ""], [byDept, r.department_id ?? ""]] as const) { const e = map.get(k) ?? emptyOutcomes(); e[o].count++; e[o].amount += amt; map.set(k, e); }
    all[o].count++; all[o].amount += amt;
  }
  const list = (m: Map<string, Record<Outcome, Cell>>) => [...m.entries()].map(([k, v]) => finish(k || null, v)).sort((a, b) => b.total.amount - a.total.amount);
  return { overall: finish(null, all), by_rule: list(byRule), by_department: list(byDept) };
}

/** "2026-Q1" → "2025-Q4"; không hợp lệ → null. */
export function previousQuarter(v: string | null | undefined): string | null {
  const m = /^(\d{4})-Q([1-4])$/.exec(v ?? ""); if (!m) return null;
  const y = Number(m[1]), q = Number(m[2]);
  return q === 1 ? `${y - 1}-Q4` : `${y}-Q${q - 1}`;
}

export const INSURER_RULE_PREFIX = "BHXH_";
/**
 * Độ phủ: trong các ca BHXH nêu (mã quy tắc BHXH_*), bao nhiêu ca hệ thống đã cảnh báo trước bằng một quy tắc khác (cùng mã ca).
 * Chỉ tính ca còn trong sổ (cảnh báo sai đã xóa không còn nên tỷ lệ có thể thấp hơn thực tế). Tỷ lệ chỉ hiện khi đủ MIN_SAMPLE ca BHXH nêu.
 */
export function insurerCoverage(rows: { case_ref?: string; rule_code: string | null; amount_at_risk?: number | null }[]) {
  const insurer = new Set<string>(), warned = new Set<string>();
  for (const r of rows) { const c = (r.case_ref ?? "").toLowerCase(); if (!c) continue; if ((r.rule_code ?? "").startsWith(INSURER_RULE_PREFIX)) insurer.add(c); else warned.add(c); }
  const pre = [...insurer].filter((c) => warned.has(c)).length;
  // Tiền: finding BHXH_* của ca đã được V2 cảnh báo là CÙNG một khoản tiền nhìn từ phía BHXH → không cộng lại vào tổng.
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);
  const distinct = new Set<string>(); let overlapAmount = 0, noCaseRows = 0;
  for (const r of rows) {
    const c = (r.case_ref ?? "").toLowerCase();
    if (!c) { noCaseRows++; continue; }
    distinct.add(c);
    if ((r.rule_code ?? "").startsWith(INSURER_RULE_PREFIX) && warned.has(c)) overlapAmount += num(r.amount_at_risk);
  }
  return { insurer_cases: insurer.size, pre_warned: pre, rate: insurer.size >= MIN_SAMPLE ? pre / insurer.size : null, insurer_overlap_amount: overlapAmount, distinct_cases: distinct.size, rows_without_case: noCaseRows };
}

/** Mã ca (chữ thường) có cả finding BHXH_* lẫn finding quy tắc khác: tiền của hai phía có thể chồng lấn (cùng một khoản nhìn từ hai nguồn). */
export function overlapCaseSet(rows: { case_ref?: string | null; rule_code: string | null }[]): Set<string> {
  const ins = new Set<string>(), oth = new Set<string>();
  for (const r of rows) { const c = (r.case_ref ?? "").toLowerCase(); if (!c) continue; ((r.rule_code ?? "").startsWith(INSURER_RULE_PREFIX) ? ins : oth).add(c); }
  return new Set([...ins].filter((c) => oth.has(c)));
}
/** Tổng tiền nguy cơ (tham khảo) + phần có thể chồng lấn. `amount_distinct` = tổng đã bỏ phần finding BHXH_* thuộc ca chồng lấn; KHÔNG phải số xuất toán. */
export function riskTotals(rows: { case_ref?: string | null; rule_code: string | null; amount_at_risk: number | null }[]) {
  const ov = overlapCaseSet(rows);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);
  let amount = 0, overlap = 0; const overlapCases = ov.size;
  for (const r of rows) { const a = num(r.amount_at_risk); amount += a; if ((r.rule_code ?? "").startsWith(INSURER_RULE_PREFIX) && ov.has((r.case_ref ?? "").toLowerCase())) overlap += a; }
  return { amount, overlap_amount: overlap, amount_distinct: amount - overlap, overlap_cases: overlapCases };
}
