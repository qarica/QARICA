// Tổng hợp tiền theo bác sĩ / nhóm lỗi / đối tượng / khoa / kỳ cho sổ rà soát BHYT. Thuần hàm, không phụ thuộc bệnh viện hay năm cụ thể.
import { COUNTS_TOWARD_TOTAL, type BatchKind } from "./bhyt-batches";
import { outcomeOf } from "./bhyt-report";
import { lineKeyOf } from "./bhyt-line-groups";
import { isDataWarning } from "./bhyt-refund";

export type DashBatch = { id: string; kind: BatchKind; period: string | null; object_type: string | null; rows_checked?: number | null; created_at?: string | null; refund_approved_at?: string | null };
/** Kỳ của lô: quý đã chọn; lô không chọn quý (tự kiểm tra, báo trước) lấy quý của ngày tạo lô. Không có cả hai thì trả null (coi như thuộc mọi kỳ). */
export const batchPeriod = (b: DashBatch): string | null => {
  if (b.period) return b.period;
  const m = /^(\d{4})-(\d{2})-/.exec(b.created_at ?? "");
  return m ? `${m[1]}-Q${Math.floor((Number(m[2]) - 1) / 3) + 1}` : null;
};
/** Bốn nguồn dữ liệu hiển thị (nhóm từ 6 loại lô): tự kiểm tra, BHXH gửi trước, sau giám định (quý + khác), chuyên đề/thanh tra. */
export type SourceGroup = "self_audit" | "pre_notice" | "post_audit" | "thematic_inspection";
export const sourceGroupOf = (k: BatchKind): SourceGroup => (k === "SELF_CHECK" ? "self_audit" : k === "PRE_NOTICE" ? "pre_notice" : k === "TOPIC" || k === "INSPECTION" ? "thematic_inspection" : "post_audit");
export type DashRow = { cost_type?: string | null; sent_at?: string | null; due_date?: string | null; batch_id: string | null; case_ref: string; rule_code: string | null; item_code: string | null; review_date: string | null; result_date?: string | null; ordering_staff_code: string | null; ordering_practitioner_id?: string | null; department_id: string | null; amount_at_risk: number | null; status: string; resolution_note?: string | null; outcome_status?: string | null; id?: string | null; line_id?: string | null; line_amount?: number | null; refund_decision?: string | null };

/**
 * Hai dòng là MỘT khi cùng mã liên kết (mã ca), cùng nội dung lỗi (mã quy tắc), cùng mã mục, cùng ngày y lệnh và cùng ngày trả kết quả
 * (quy tắc do người dùng chốt). Ca nêu ở cả quý lẫn chuyên đề với các điều kiện trên giống nhau chỉ tính một lần.
 */
export const dedupeKey = (r: DashRow) => [r.case_ref.toLowerCase(), r.rule_code ?? "", (r.item_code ?? "").toLowerCase(), r.review_date ?? "", r.result_date ?? ""].join("|");

export type Money = { n: number; amount: number; rejected: number };
const zero = (): Money => ({ n: 0, amount: 0, rejected: 0 });
/**
 * Kết cục của một dòng. Luồng xuất toán 18/12/2026: lô chính thức ĐÃ DUYỆT thì lấy theo lựa chọn từng dòng (Đồng ý xuất toán = bị xuất toán,
 * tiền = tiền dòng như khi duyệt lô; Không đồng ý = BHXH chấp nhận giải trình). Lô chưa duyệt / dữ liệu cũ: theo trạng thái xử lý như trước.
 */
type Out = ReturnType<typeof outcomeOf>;
type Scored = DashRow & { _out?: Out; _refundLine?: string | null; _refundAmt?: number };
export function rowOutcome(r: DashRow, b: DashBatch | undefined): { out: Out; refundLine: string | null; refundAmt: number } {
  if (b?.refund_approved_at && !isDataWarning(r.rule_code)) {
    if (r.refund_decision === "AGREE") return { out: "REJECTED", refundLine: lineKeyOf({ ...r, id: r.id ?? "" } as never), refundAmt: r.line_amount ?? r.amount_at_risk ?? 0 };
    if (r.refund_decision === "DISAGREE") return { out: "EXPLAINED", refundLine: null, refundAmt: 0 };
  }
  return { out: outcomeOf(r.status ?? "", r.resolution_note, r.outcome_status), refundLine: null, refundAmt: 0 };
}
// Một dòng file gốc bị nhiều quy tắc bắt chỉ cộng tiền xuất toán một lần trong mỗi ô tổng.
const lineSeen = new WeakMap<Money, Set<string>>();
const add = (m: Money, r: Scored) => {
  m.n++; m.amount += r.amount_at_risk ?? 0;
  const out = r._out ?? (r.status === "REJECTED" ? "REJECTED" : "OPEN");
  if (out !== "REJECTED") return;
  if (!r._refundLine) { m.rejected += r.amount_at_risk ?? 0; return; }
  let set = lineSeen.get(m); if (!set) { set = new Set(); lineSeen.set(m, set); }
  if (!set.has(r._refundLine)) { set.add(r._refundLine); m.rejected += r._refundAmt ?? 0; }
};

export type DoctorRow = { staff_code: string; practitioner_id: string | null; quarterly: Money; topic: Money; inspection: Money; other: Money; total: Money };
export type Dashboard = {
  counted_rows: number; deduped_away: number; self_check_rows: number; pre_notice_rows: number; pre_notice_confirmed: number;
  /** Tiền chính thức sau gộp trùng, tách theo nguồn của dòng được giữ. */
  official: { post_audit: Money; thematic_inspection: Money };
  /** Kết cục của các dòng chính thức đã gộp trùng, theo trạng thái xử lý. */
  outcome: { open: Money; explained: Money; corrected: Money; rejected: Money; auto_closed: Money; closed_other: Money };
  /** BHXH gửi trước (không cộng tiền chính thức): số tiền cảnh báo sớm, ca đã vào file chính thức, ca đã điều chỉnh sớm. */
  pre_notice: { money: Money; matched_official: number; handled_early: number };
  /** Tự kiểm tra: tỷ lệ lỗi = ca lỗi trong sổ / tổng dòng đã kiểm (chỉ tính các lô có số dòng đã kiểm). */
  self_audit: { batches: number; rows_checked: number; findings: number; rate: number | null };
  /** Bảng theo khoa: tự kiểm tra (số ca lỗi; không tách được tỷ lệ vì số dòng đã kiểm chỉ lưu theo lô), BHXH gửi trước, tiền chính thức, còn mở, bị xuất toán. */
  by_department_detail: { key: string | null; self_findings: number; pre_notice: number; official: Money; open: Money; rejected: Money }[];
  total: Money; cases: number;
  by_rule: { key: string; money: Money }[]; by_object: { key: string; money: Money }[]; by_department: { key: string | null; money: Money }[];
  by_period: { key: string; money: Money }[]; by_doctor: DoctorRow[];
};

/** Chỉ các lô được cộng tiền (không phải tự kiểm tra) và thuộc phạm vi kỳ đang xem; sau đó gộp dòng trùng. */
export function buildDashboard(rows: DashRow[], batches: Map<string, DashBatch>, opts: { year?: string; quarter?: string; sources?: SourceGroup[] } = {}): Dashboard {
  const inScope = (b: DashBatch | undefined) => {
    if (!b) return false;
    const per = batchPeriod(b);
    if (opts.quarter) return per === opts.quarter;
    if (opts.year) return per === null ? b.kind === "SELF_CHECK" || b.kind === "PRE_NOTICE" : per.startsWith(`${opts.year}-`);
    return true;
  };
  let selfCheck = 0; let preNotice = 0;
  const preKeys = new Set<string>();
  const preSeen = new Map<string, DashRow>();
  const selfBatches = new Map<string, { rows: number; findings: number }>();
  const seen = new Map<string, DashRow & { _batch: DashBatch }>();
  // Khóa của mọi dòng chính thức trong kỳ (bất kể bộ lọc nguồn) để đối chiếu ca BHXH gửi trước cho đúng.
  const officialKeys = new Set<string>();
  const selfByDept = new Map<string, number>();
  const wanted = (k: BatchKind) => !opts.sources || opts.sources.includes(sourceGroupOf(k));
  let counted = 0;
  for (const r of rows) {
    const b = r.batch_id ? batches.get(r.batch_id) : undefined;
    if (!b) continue;
    if (COUNTS_TOWARD_TOTAL[b.kind] && inScope(b)) officialKeys.add(dedupeKey(r));
    if (!wanted(b.kind)) continue;
    if (!COUNTS_TOWARD_TOTAL[b.kind] && !inScope(b)) continue;
    if (b.kind === "PRE_NOTICE") {
      preNotice++; const k = dedupeKey(r); preKeys.add(k);
      const pp = preSeen.get(k); if (!pp || (r.amount_at_risk ?? 0) > (pp.amount_at_risk ?? 0)) preSeen.set(k, r);
      continue;
    }
    if (!COUNTS_TOWARD_TOTAL[b.kind]) {
      selfCheck++; selfByDept.set(r.department_id ?? "", (selfByDept.get(r.department_id ?? "") ?? 0) + 1);
      const sb = selfBatches.get(b.id) ?? { rows: b.rows_checked ?? 0, findings: 0 }; sb.findings++; selfBatches.set(b.id, sb);
      continue;
    }
    if (!inScope(b)) continue;
    counted++;
    const k = dedupeKey(r);
    const prev = seen.get(k);
    // Giữ dòng có số tiền lớn hơn (cùng một khoản nêu ở hai nguồn thì chỉ tính một lần).
    if (!prev || (r.amount_at_risk ?? 0) > (prev.amount_at_risk ?? 0)) seen.set(k, { ...r, _batch: b });
  }
  const unique: (Scored & { _batch: DashBatch })[] = [...seen.values()].map((r) => { const o = rowOutcome(r, r._batch); return { ...r, _out: o.out, _refundLine: o.refundLine, _refundAmt: o.refundAmt }; });
  const official = { post_audit: zero(), thematic_inspection: zero() };
  const outcome = { open: zero(), explained: zero(), corrected: zero(), rejected: zero(), auto_closed: zero(), closed_other: zero() };
  const bucket = { OPEN: outcome.open, EXPLAINED: outcome.explained, CORRECTED: outcome.corrected, REJECTED: outcome.rejected, AUTO_CLOSED: outcome.auto_closed, CLOSED_OTHER: outcome.closed_other };
  for (const r of unique) {
    add(sourceGroupOf(r._batch.kind) === "thematic_inspection" ? official.thematic_inspection : official.post_audit, r);
    add(bucket[r._out!], r);
  }
  const preMoney = zero(); let preHandled = 0;
  for (const r of preSeen.values()) { add(preMoney, r); if (r.status === "CORRECTED") preHandled++; }
  // Lô tự kiểm tra có số dòng đã kiểm mới đưa vào tỷ lệ; lô chưa nhập số dòng không làm sai mẫu số.
  // Lô sạch (không có ca lỗi) vẫn phải nằm trong mẫu số, nên duyệt theo danh sách lô chứ không theo các dòng ca lỗi.
  for (const b of batches.values()) if (b.kind === "SELF_CHECK" && wanted(b.kind) && inScope(b) && !selfBatches.has(b.id)) selfBatches.set(b.id, { rows: b.rows_checked ?? 0, findings: 0 });
  const selfWithRows = [...selfBatches.values()].filter((x) => x.rows > 0);
  const selfRows = selfWithRows.reduce((a, x) => a + x.rows, 0), selfFindings = selfWithRows.reduce((a, x) => a + x.findings, 0);
  const total = zero(); const rule = new Map<string, Money>(); const obj = new Map<string, Money>(); const dept = new Map<string, Money>(); const per = new Map<string, Money>(); const docs = new Map<string, DoctorRow>();
  const get = <K>(m: Map<K, Money>, k: K) => { let v = m.get(k); if (!v) { v = zero(); m.set(k, v); } return v; };
  for (const r of unique) {
    add(total, r);
    add(get(rule, r.rule_code ?? "(không rõ)"), r);
    add(get(obj, r.cost_type ?? r._batch.object_type ?? "UNSET"), r);
    add(get(dept, r.department_id ?? ""), r);
    add(get(per, r._batch.period ?? "(không kỳ)"), r);
    const code = (r.ordering_staff_code ?? "").trim() || "(chưa có mã)";
    let d = docs.get(code);
    if (!d) { d = { staff_code: code, practitioner_id: r.ordering_practitioner_id ?? null, quarterly: zero(), topic: zero(), inspection: zero(), other: zero(), total: zero() }; docs.set(code, d); }
    add(d.total, r);
    add(r._batch.kind === "QUARTERLY" ? d.quarterly : r._batch.kind === "TOPIC" ? d.topic : r._batch.kind === "INSPECTION" ? d.inspection : d.other, r);
  }
  const deptRows = new Map<string, { key: string | null; self_findings: number; pre_notice: number; official: Money; open: Money; rejected: Money }>();
  const dd = (id: string | null) => { const k = id ?? ""; let v = deptRows.get(k); if (!v) { v = { key: id || null, self_findings: 0, pre_notice: 0, official: zero(), open: zero(), rejected: zero() }; deptRows.set(k, v); } return v; };
  for (const [k, n] of selfByDept) dd(k || null).self_findings += n;
  for (const r of preSeen.values()) dd(r.department_id ?? null).pre_notice++;
  for (const r of unique) { const v = dd(r.department_id ?? null); add(v.official, r); const o = r._out; if (o === "REJECTED") add(v.rejected, r); else if (o === "OPEN") add(v.open, r); }
  const sortMoney = <T extends { money: Money }>(a: T[]) => a.sort((x, y) => y.money.amount - x.money.amount || y.money.n - x.money.n);
  return {
    counted_rows: counted, deduped_away: counted - unique.length, self_check_rows: selfCheck, pre_notice_rows: preNotice, pre_notice_confirmed: [...preKeys].filter((k) => officialKeys.has(k)).length, total,
    official, outcome,
    pre_notice: { money: preMoney, matched_official: [...preSeen.keys()].filter((k) => officialKeys.has(k)).length, handled_early: preHandled },
    self_audit: { batches: selfWithRows.length, rows_checked: selfRows, findings: selfFindings, rate: selfRows > 0 ? (selfFindings / selfRows) * 100 : null },
    cases: new Set(unique.map((r) => r.case_ref.toLowerCase())).size,
    by_rule: sortMoney([...rule].map(([key, money]) => ({ key, money }))),
    by_object: sortMoney([...obj].map(([key, money]) => ({ key, money }))),
    by_department: sortMoney([...dept].map(([key, money]) => ({ key: key || null, money }))),
    by_period: [...per].map(([key, money]) => ({ key, money })).sort((x, y) => x.key.localeCompare(y.key)),
    by_department_detail: [...deptRows.values()].sort((x, y) => y.official.amount - x.official.amount || y.pre_notice - x.pre_notice || y.self_findings - x.self_findings),
    by_doctor: [...docs.values()].sort((x, y) => y.total.amount - x.total.amount || y.total.n - x.total.n),
  };
}

/** Năm trước của một kỳ lọc: "2026" → "2025". */
export const previousYear = (y: string) => (/^\d{4}$/.test(y) ? String(Number(y) - 1) : "");
/** Quý cùng kỳ năm trước: "2026-Q3" → "2025-Q3". */
export const sameQuarterLastYear = (q: string) => { const m = /^(\d{4})-(Q[1-4])$/.exec(q); return m ? `${Number(m[1]) - 1}-${m[2]}` : ""; };

/**
 * Hạn xử lý: trong các ca đã gửi về khoa mà kết cục vẫn là "Còn mở" — quá hạn (hạn < hôm nay), sắp đến hạn (trong N ngày tới), chưa đặt hạn.
 * Ngưỡng N do người xem chọn trên giao diện; hạn của từng ca do phòng QLCL/BHYT đặt khi gửi khoa (không viết cứng số ngày).
 */
export type DeadlineSummary = { overdue: Money; due_soon: Money; no_due: Money; soon_days: number; by_department: { key: string | null; overdue: number; due_soon: number }[] };
export function deadlineSummary(rows: DashRow[], today: string, soonDays: number): DeadlineSummary {
  const out: DeadlineSummary = { overdue: zero(), due_soon: zero(), no_due: zero(), soon_days: soonDays, by_department: [] };
  const lim = new Date(`${today}T00:00:00Z`); lim.setUTCDate(lim.getUTCDate() + soonDays);
  const soonEnd = lim.toISOString().slice(0, 10);
  const dep = new Map<string, { key: string | null; overdue: number; due_soon: number }>();
  const d = (id: string | null) => { const k = id ?? ""; let v = dep.get(k); if (!v) { v = { key: id || null, overdue: 0, due_soon: 0 }; dep.set(k, v); } return v; };
  for (const r of rows) {
    if (!r.sent_at || outcomeOf(r.status ?? "", r.resolution_note, r.outcome_status) !== "OPEN") continue;
    if (!r.due_date) { add(out.no_due, r); continue; }
    if (r.due_date < today) { add(out.overdue, r); d(r.department_id ?? null).overdue++; }
    else if (r.due_date <= soonEnd) { add(out.due_soon, r); d(r.department_id ?? null).due_soon++; }
  }
  out.by_department = [...dep.values()].sort((x, y) => y.overdue - x.overdue || y.due_soon - x.due_soon);
  return out;
}
