// Tổng hợp tiền theo bác sĩ / nhóm lỗi / đối tượng / khoa / kỳ cho sổ rà soát BHYT. Thuần hàm, không phụ thuộc bệnh viện hay năm cụ thể.
import { COUNTS_TOWARD_TOTAL, type BatchKind } from "./bhyt-batches";

export type DashBatch = { id: string; kind: BatchKind; period: string | null; object_type: string | null };
export type DashRow = { batch_id: string | null; case_ref: string; rule_code: string | null; item_code: string | null; review_date: string | null; result_date?: string | null; ordering_staff_code: string | null; ordering_practitioner_id?: string | null; department_id: string | null; amount_at_risk: number | null; status: string };

/**
 * Hai dòng là MỘT khi cùng mã liên kết (mã ca), cùng nội dung lỗi (mã quy tắc), cùng mã mục, cùng ngày y lệnh và cùng ngày trả kết quả
 * (quy tắc do người dùng chốt). Ca nêu ở cả quý lẫn chuyên đề với các điều kiện trên giống nhau chỉ tính một lần.
 */
export const dedupeKey = (r: DashRow) => [r.case_ref.toLowerCase(), r.rule_code ?? "", (r.item_code ?? "").toLowerCase(), r.review_date ?? "", r.result_date ?? ""].join("|");

export type Money = { n: number; amount: number; rejected: number };
const zero = (): Money => ({ n: 0, amount: 0, rejected: 0 });
const add = (m: Money, r: DashRow) => { m.n++; m.amount += r.amount_at_risk ?? 0; if (r.status === "REJECTED") m.rejected += r.amount_at_risk ?? 0; };

export type DoctorRow = { staff_code: string; practitioner_id: string | null; quarterly: Money; topic: Money; inspection: Money; other: Money; total: Money };
export type Dashboard = {
  counted_rows: number; deduped_away: number; self_check_rows: number; pre_notice_rows: number; pre_notice_confirmed: number;
  total: Money; cases: number;
  by_rule: { key: string; money: Money }[]; by_object: { key: string; money: Money }[]; by_department: { key: string | null; money: Money }[];
  by_period: { key: string; money: Money }[]; by_doctor: DoctorRow[];
};

/** Chỉ các lô được cộng tiền (không phải tự kiểm tra) và thuộc phạm vi kỳ đang xem; sau đó gộp dòng trùng. */
export function buildDashboard(rows: DashRow[], batches: Map<string, DashBatch>, opts: { year?: string; quarter?: string } = {}): Dashboard {
  const inScope = (b: DashBatch | undefined) => {
    if (!b) return false;
    if (opts.quarter) return b.period === opts.quarter;
    if (opts.year) return !!b.period && b.period.startsWith(`${opts.year}-`);
    return true;
  };
  let selfCheck = 0; let preNotice = 0;
  const preKeys = new Set<string>();
  const seen = new Map<string, DashRow & { _batch: DashBatch }>();
  let counted = 0;
  for (const r of rows) {
    const b = r.batch_id ? batches.get(r.batch_id) : undefined;
    if (!b) continue;
    if (b.kind === "PRE_NOTICE") { preNotice++; preKeys.add(dedupeKey(r)); continue; }
    if (!COUNTS_TOWARD_TOTAL[b.kind]) { selfCheck++; continue; }
    if (!inScope(b)) continue;
    counted++;
    const k = dedupeKey(r);
    const prev = seen.get(k);
    // Giữ dòng có số tiền lớn hơn (cùng một khoản nêu ở hai nguồn thì chỉ tính một lần).
    if (!prev || (r.amount_at_risk ?? 0) > (prev.amount_at_risk ?? 0)) seen.set(k, { ...r, _batch: b });
  }
  const unique = [...seen.values()];
  const total = zero(); const rule = new Map<string, Money>(); const obj = new Map<string, Money>(); const dept = new Map<string, Money>(); const per = new Map<string, Money>(); const docs = new Map<string, DoctorRow>();
  const get = <K>(m: Map<K, Money>, k: K) => { let v = m.get(k); if (!v) { v = zero(); m.set(k, v); } return v; };
  for (const r of unique) {
    add(total, r);
    add(get(rule, r.rule_code ?? "(không rõ)"), r);
    add(get(obj, r._batch.object_type ?? "UNSET"), r);
    add(get(dept, r.department_id ?? ""), r);
    add(get(per, r._batch.period ?? "(không kỳ)"), r);
    const code = (r.ordering_staff_code ?? "").trim() || "(chưa có mã)";
    let d = docs.get(code);
    if (!d) { d = { staff_code: code, practitioner_id: r.ordering_practitioner_id ?? null, quarterly: zero(), topic: zero(), inspection: zero(), other: zero(), total: zero() }; docs.set(code, d); }
    add(d.total, r);
    add(r._batch.kind === "QUARTERLY" ? d.quarterly : r._batch.kind === "TOPIC" ? d.topic : r._batch.kind === "INSPECTION" ? d.inspection : d.other, r);
  }
  const sortMoney = <T extends { money: Money }>(a: T[]) => a.sort((x, y) => y.money.amount - x.money.amount || y.money.n - x.money.n);
  return {
    counted_rows: counted, deduped_away: counted - unique.length, self_check_rows: selfCheck, pre_notice_rows: preNotice, pre_notice_confirmed: [...preKeys].filter((k) => seen.has(k)).length, total,
    cases: new Set(unique.map((r) => r.case_ref.toLowerCase())).size,
    by_rule: sortMoney([...rule].map(([key, money]) => ({ key, money }))),
    by_object: sortMoney([...obj].map(([key, money]) => ({ key, money }))),
    by_department: sortMoney([...dept].map(([key, money]) => ({ key: key || null, money }))),
    by_period: [...per].map(([key, money]) => ({ key, money })).sort((x, y) => x.key.localeCompare(y.key)),
    by_doctor: [...docs.values()].sort((x, y) => y.total.amount - x.total.amount || y.total.n - x.total.n),
  };
}

/** Năm trước của một kỳ lọc: "2026" → "2025". */
export const previousYear = (y: string) => (/^\d{4}$/.test(y) ? String(Number(y) - 1) : "");
/** Quý cùng kỳ năm trước: "2026-Q3" → "2025-Q3". */
export const sameQuarterLastYear = (q: string) => { const m = /^(\d{4})-(Q[1-4])$/.exec(q); return m ? `${Number(m[1]) - 1}-${m[2]}` : ""; };
