import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Giường nằm ghép theo CV 644/TTKS-NV (chuyên đề KT251) — phương án PA1 = đúng nội dung công văn:
// B1 tách thời gian nằm theo mã giường/ngày/khoa (ngày đầu từ giờ y lệnh, ngày cuối đến giờ kết quả);
// B2 nằm ghép = trùng > 4 giờ với người bệnh khác cùng mã giường/ngày/khoa; SL_TINH = 1/ngày, tổng không vượt số lượng đề nghị;
// B3 tiền kiểm tra = SL_TINH × đơn giá × mức hưởng × (tỷ lệ TT bệnh viện − tỷ lệ đúng); ghép 2 → 50%, ghép từ 3 → 33%.
// KHÔNG gồm PA2/PA2C (điều kiện khoa hết giường): đó là đề xuất của BHXH Hà Nội, chưa phải quy định. Là cảnh báo cần đối chiếu.
export const SHARED_BED_OVERLAP_MIN = 240;
const DAY_MS = 86_400_000;
const MIN_MS = 60_000;

const toMs = (v: string | null | undefined): number | null => {
  if (!v || v.length <= 10) return null; // cần có giờ; thiếu giờ thì bỏ qua, không đoán
  const t = Date.parse(v.length === 16 ? `${v}:00Z` : v.replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? "" : "Z"));
  return Number.isNaN(t) ? null : t;
};
const pct = (v: number | null | undefined, dflt: number) => (v === null || v === undefined ? dflt : v > 1 ? v / 100 : v);

type Seg = { patient: string; from: number; to: number; line: ReviewLine };

export function runSharedBedChecks(lines: ReviewLine[], isBedLine: (l: ReviewLine) => boolean): FindingDraft[] {
  const groups = new Map<string, Seg[]>();
  const lineDays = new Map<ReviewLine, { key: string; day: number; seg: Seg }[]>();
  for (const l of lines) {
    if (!isBedLine(l) || !l.bed_code || !l.department || /^K\d{3}/i.test(l.bed_code.trim())) continue;
    const s = toMs(l.order_at ?? l.order_date), e = toMs(l.result_at ?? l.result_date);
    if (s === null || e === null || e <= s) continue;
    const patient = (l.patient_code ?? l.case_ref).toLowerCase();
    for (let d = Math.floor(s / DAY_MS) * DAY_MS; d < e; d += DAY_MS) {
      const from = Math.max(s, d), to = Math.min(e, d + DAY_MS);
      if (to <= from) continue;
      const key = `${l.department.trim().toLowerCase()}|${l.bed_code.trim().toLowerCase()}|${d}`;
      const seg = { patient, from, to, line: l };
      groups.set(key, [...(groups.get(key) ?? []), seg]);
      lineDays.set(l, [...(lineDays.get(l) ?? []), { key, day: d, seg }]);
    }
  }
  const out: FindingDraft[] = [];
  for (const [l, days] of lineDays) {
    const price = l.unit_price, rate = pct(l.benefit_rate, 1), paid = pct(l.pay_ratio, 1);
    const hits: { day: number; n: number; dc: number }[] = [];
    for (const { key, day, seg } of days) {
      // Gộp các đoạn cùng người bệnh (y lệnh giường bị tách 2 dòng không được đếm thành 2 người).
      const overlaps = (groups.get(key) ?? []).filter(o => o.patient !== seg.patient)
        .map(o => ({ patient: o.patient, from: Math.max(o.from, seg.from), to: Math.min(o.to, seg.to) }))
        .filter(o => o.to - o.from > SHARED_BED_OVERLAP_MIN * MIN_MS);
      let n = 1;
      for (const a of overlaps) {
        const active = new Set(overlaps.filter(o => o.from <= a.from &&
          o.to - a.from > SHARED_BED_OVERLAP_MIN * MIN_MS).map(o => o.patient));
        n = Math.max(n, 1 + active.size);
      }
      if (n >= 2) hits.push({ day, n, dc: n === 2 ? 0.5 : 0.33 });
    }
    if (!hits.length) continue;
    const qty = l.quantity ?? null;
    const sl = qty !== null && qty >= 1 ? hits.slice(0, Math.floor(qty)) : hits;
    const unit = qty !== null && qty > 0 && qty < 1 ? qty : 1;
    const refund = price === null ? null : sl.reduce((n, h) => n + unit * price * rate * Math.max(0, paid - h.dc), 0);
    if (refund !== null && refund <= 0) continue; // bệnh viện đã đề nghị đúng tỷ lệ ghép
    const date = (d: number) => new Date(d).toISOString().slice(0, 10);
    out.push({
      case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "BED_SHARED_UNDERPAID_RATIO", issue_type: "KHAC", risk_level: "MEDIUM",
      item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff,
      amount_at_risk: refund === null ? null : Math.round(refund),
      description: `Mã giường ${l.bed_code} trùng > 4 giờ với người bệnh khác ${sl.length} ngày (${sl.slice(0, 5).map((h) => `${date(h.day)}: ghép ${h.n}`).join("; ")}${sl.length > 5 ? "; …" : ""}) nhưng thanh toán ${Math.round(paid * 100)}%; theo CV 644 chỉ ${sl.some((h) => h.n >= 3) ? "50% (ghép 2) hoặc 33% (ghép từ 3)" : "50% (ghép 2)"}. Chưa xét khoa còn giường trống — cần đối chiếu số giường thực kê và hồ sơ.`,
    });
  }
  return out;
}

export const BED_MAX_PATIENTS_PER_DAY = 6;
/** Một mã giường trong ngày có trên 6 lượt người bệnh (CV 8216/BHXH-CĐBHYT, chỉ tiêu 2.2): số lượt phải phù hợp thực tế điều trị. Cảnh báo đối chiếu; cần ngày y lệnh (có hoặc không có giờ). */
export function runBedDailyTurnoverChecks(lines: ReviewLine[], isBedLine: (l: ReviewLine) => boolean): FindingDraft[] {
  const groups = new Map<string, { patients: Set<string>; first: ReviewLine; day: string }>();
  for (const l of lines) {
    if (!isBedLine(l) || !l.bed_code || !l.department || /^K\d{3}/i.test(l.bed_code.trim())) continue;
    const startRaw = l.order_at ?? l.order_date, endRaw = l.result_at ?? l.result_date;
    if (!startRaw) continue;
    const s = Date.parse(`${startRaw.slice(0, 10)}T00:00:00Z`), e = endRaw ? Date.parse(`${endRaw.slice(0, 10)}T00:00:00Z`) : s;
    if (Number.isNaN(s) || Number.isNaN(e)) continue;
    const patient = (l.patient_code ?? l.case_ref).toLowerCase();
    for (let d = s; d <= Math.max(s, Math.min(e, s + 31 * DAY_MS)); d += DAY_MS) {
      const day = new Date(d).toISOString().slice(0, 10);
      const key = `${l.department.trim().toLowerCase()}|${l.bed_code.trim().toLowerCase()}|${day}`;
      const g = groups.get(key) ?? { patients: new Set<string>(), first: l, day };
      g.patients.add(patient); groups.set(key, g);
    }
  }
  const out: FindingDraft[] = [];
  for (const g of groups.values()) {
    if (g.patients.size <= BED_MAX_PATIENTS_PER_DAY) continue;
    const l = g.first;
    out.push({ case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "BED_DAILY_TURNOVER_OVER_6", issue_type: "KHAC", risk_level: "LOW",
      item_code: l.item_code, item_name: l.item_name, order_date: g.day, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null,
      description: `Mã giường ${l.bed_code} ngày ${g.day} có ${g.patients.size} người bệnh (> ${BED_MAX_PATIENTS_PER_DAY}). Đối chiếu thực tế điều trị: giường ban ngày ghi theo từng ngày; giường kê thêm ghi ký tự T, không dùng chung một mã cho nhiều giường.` });
  }
  return out;
}
