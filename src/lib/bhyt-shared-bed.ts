import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { isFoldingBedCode, physicalBedKey } from "./bhyt-bed-code";

// Giường nằm ghép theo CV 644/TTKS-NV (chuyên đề KT251) — phương án PA1 = đúng nội dung công văn:
// B1 tách thời gian nằm theo mã giường/ngày/khoa (ngày đầu từ giờ y lệnh, ngày cuối đến giờ kết quả);
// B2 nằm ghép = trùng > 4 giờ với người bệnh khác cùng mã giường/ngày/khoa; SL_TINH = 1/ngày, tổng không vượt số lượng đề nghị;
// B3 tiền kiểm tra = SL_TINH × đơn giá × mức hưởng × (tỷ lệ TT bệnh viện − tỷ lệ đúng); ghép 2 → 50%, ghép từ 3 → 33%.
// KHÔNG gồm PA2/PA2C (điều kiện khoa hết giường): đó là đề xuất của BHXH Hà Nội, chưa phải quy định. Là cảnh báo cần đối chiếu.
export const SHARED_BED_OVERLAP_MIN = 240;
const DAY_MS = 86_400_000;
const MIN_MS = 60_000;

// Giờ hồ sơ BHYT là giờ địa phương (không kèm múi giờ). Luôn lấy "giờ trên tường" YYYY-MM-DDTHH:MM, bỏ hậu tố múi giờ nếu có,
// để cùng một dòng không bị lệch ngày giữa các nguồn có/không có offset.
export const toWallMs = (v: string | null | undefined): number | null => {
  if (!v || v.length <= 10) return null; // cần có giờ; thiếu giờ thì bỏ qua, không đoán
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/.exec(v.trim());
  if (!m || Number(m[2]) > 23 || Number(m[3]) > 59) return null;
  const t = Date.parse(`${m[1]}T${m[2]}:${m[3]}:00Z`);
  return !Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== m[1] ? null : t;
};
const toMs = toWallMs;
/** ReviewLine giữ TYLE_TT_DV/MUC_HUONG theo thang 0–100 từ file. 1 là 1%, không phải 100%. */
const pct = (v: number | null | undefined): number | null => (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100 ? null : v / 100);

/** Số dòng giường không đánh giá được theo nguyên nhân (để báo "quy tắc không đánh giá được" thay vì coi là PASS). */
export type BedCoverage = { considered: number; missingPatient: number; missingTime: number; badQuantity: number; assessed: number; /** Dòng ghi nhiều giường (";") hoặc không xác định được một giường duy nhất → không quy được thời gian cho từng giường. */ ambiguousBed?: number };

/** Khoảng ngày (ISO) mà một phần phân vùng "sở hữu": dòng giường được tính theo NGÀY BẮT ĐẦU của dòng. */
export type OwnDays = { from: string; to: string };
export const startDayOf = (l: ReviewLine): string | null => { const v = l.order_at ?? l.order_date; return v ? v.slice(0, 10) : null; };
const inOwn = (own: OwnDays | undefined, l: ReviewLine) => { if (!own) return true; const d = startDayOf(l); return !!d && d >= own.from && d <= own.to; };

type Seg = { patient: string; from: number; to: number; line: ReviewLine };

export function runSharedBedChecks(lines: ReviewLine[], isBedLine: (l: ReviewLine) => boolean, coverage?: BedCoverage, rec?: EvidenceRecorder, own?: OwnDays): FindingDraft[] {
  const cov = coverage ?? { considered: 0, missingPatient: 0, missingTime: 0, badQuantity: 0, assessed: 0 };
  const R0 = rec ?? new EvidenceRecorder();
  // Phân vùng theo ngày: một dòng chỉ được "sở hữu" (đếm bằng chứng + phát phát hiện) ở phần có ngày bắt đầu của dòng nằm trong own; dòng của phần khác chỉ góp vào việc đếm chồng lấn.
  const owned = (l: ReviewLine) => inOwn(own, l);
  const R = R0; const RC = "BED_SHARED_UNDERPAID_RATIO"; R.ran(RC);
  const groups = new Map<string, Seg[]>();
  const lineDays = new Map<ReviewLine, { key: string; day: number; seg: Seg }[]>();
  for (const l of lines) {
    if (!isBedLine(l) || !l.bed_code || !l.department || isFoldingBedCode(l.bed_code)) continue;
    if (owned(l)) cov.considered++;
    const bedKey = physicalBedKey(l.bed_code, l.department);
    if (!bedKey) { if (owned(l)) cov.ambiguousBed = (cov.ambiguousBed ?? 0) + 1; if (owned(l)) R.noData(RC, "Mã giường không xác định được một giường vật lý"); continue; }
    const s = toMs(l.order_at ?? l.order_date), e = toMs(l.result_at ?? l.result_date);
    if (s === null || e === null || e <= s || e - s > 400 * DAY_MS) { if (owned(l)) cov.missingTime++; if (owned(l)) R.noData(RC, "Dòng giường thiếu hoặc sai thời gian bắt đầu/kết thúc"); continue; }
    // Số lượng 0/âm: dòng không phát sinh tiền giường, không đưa vào so sánh.
    if (l.quantity !== null && l.quantity !== undefined && !(l.quantity > 0)) { if (owned(l)) cov.badQuantity++; if (owned(l)) R.noData(RC, "Dòng giường số lượng ≤ 0"); continue; }
    // Không dùng MA_LK (case_ref) thay MA_BN: thiếu mã người bệnh thì không khẳng định được "người khác".
    const patient = l.patient_code?.trim().toLowerCase();
    if (!patient || /^(0+|unknown|null|undefined|n\/a|-)$/.test(patient)) { if (owned(l)) cov.missingPatient++; if (owned(l)) R.noData(RC, "Dòng giường thiếu mã người bệnh"); continue; }
    if (owned(l)) cov.assessed++; if (owned(l)) R.ok(RC);
    const isOwn = owned(l);
    for (let d = Math.floor(s / DAY_MS) * DAY_MS; d < e; d += DAY_MS) {
      const from = Math.max(s, d), to = Math.min(e, d + DAY_MS);
      if (to <= from) continue;
      const key = `${bedKey}|${d}`;
      const seg = { patient, from, to, line: l };
      groups.set(key, [...(groups.get(key) ?? []), seg]);
      if (isOwn) lineDays.set(l, [...(lineDays.get(l) ?? []), { key, day: d, seg }]);
    }
  }
  // Gộp thời gian liên tục theo từng người bệnh trước khi so sánh. Không nối khoảng trống.
  const patientSpans = new Map<string, Map<string, { from: number; to: number }[]>>();
  for (const [key, segments] of groups) {
    const patients = new Map<string, { from: number; to: number }[]>();
    for (const s of segments) {
      const spans = patients.get(s.patient) ?? [];
      spans.push({ from: s.from, to: s.to });
      patients.set(s.patient, spans);
    }
    for (const [patient, spans] of patients) {
      const union: typeof spans = [];
      for (const s of spans.sort((a, b) => a.from - b.from || a.to - b.to)) {
        const last = union[union.length - 1];
        if (last && s.from <= last.to) last.to = Math.max(last.to, s.to);
        else union.push({ ...s });
      }
      patients.set(patient, union);
    }
    patientSpans.set(key, patients);
  }
  const out: FindingDraft[] = [];
  for (const [l, days] of lineDays) {
    const price = l.unit_price, rate = pct(l.benefit_rate), paid = pct(l.pay_ratio);
    const hits: { day: number; n: number; dc: number }[] = [];
    let fragmented = false;
    for (const { key, day, seg } of days) {
      const patients = patientSpans.get(key);
      const ownSpan = patients?.get(seg.patient)?.find(s => s.from <= seg.from && s.to >= seg.to);
      if (!patients || !ownSpan) continue;
      const overlaps: { patient: string; from: number; to: number }[] = [];
      for (const [patient, spans] of patients) {
        if (patient === seg.patient) continue;
        for (const s of spans) {
          const from = Math.max(s.from, ownSpan.from), to = Math.min(s.to, ownSpan.to);
          if (to - from > SHARED_BED_OVERLAP_MIN * MIN_MS) overlaps.push({ patient, from, to });
        }
      }
      // Chỉ gắn cảnh báo vào dòng thực sự giao với khoảng ghép đủ ngưỡng.
      let n = 1, localN = 1;
      for (const a of overlaps) {
        const active = overlaps.filter(o => o.from <= a.from && o.to - a.from > SHARED_BED_OVERLAP_MIN * MIN_MS);
        const to = Math.min(...active.map(o => o.to));
        if (Math.min(to, seg.to) <= Math.max(a.from, seg.from)) continue;
        n = Math.max(n, 1 + new Set(active.map(o => o.patient)).size);
      }
      const local = overlaps.map(o => ({ ...o, from: Math.max(o.from, seg.from), to: Math.min(o.to, seg.to) })).filter(o => o.to - o.from > SHARED_BED_OVERLAP_MIN * MIN_MS);
      for (const a of local) localN = Math.max(localN, 1 + new Set(local.filter(o => o.from <= a.from && o.to - a.from > SHARED_BED_OVERLAP_MIN * MIN_MS).map(o => o.patient)).size);
      if (n >= 2) {
        // Nhiều dòng của chính người bệnh trong một khoảng liên tục: chưa đủ căn cứ phân bổ tiền theo dòng.
        const ownRows = (groups.get(key) ?? []).filter(s => s.patient === seg.patient && s.to > ownSpan.from && s.from < ownSpan.to);
        fragmented ||= localN < n || ownRows.length > 1;
        hits.push({ day, n, dc: n === 2 ? 0.5 : 0.33 });
      }
    }
    if (!hits.length) continue;
    const qty = l.quantity ?? null;
    if (paid !== null && hits.every(h => paid <= h.dc)) continue;
    // Giới hạn trên cả dòng XML, bao gồm phần ngày lẻ. Không tự chọn ngày ghép 2 hay 3 khi thiếu căn cứ.
    const capped = qty !== null && Number.isFinite(qty) && qty > 0 && qty < hits.length;
    const ambiguous = capped && hits.some(h => h.dc !== hits[0].dc);
    const sl = capped && !ambiguous ? hits.slice(0, Math.ceil(qty)) : hits;
    // Thiếu đơn giá / mức hưởng / tỷ lệ thanh toán / số lượng → không tính tiền (null), không mặc định 100%.
    const missing = [l.unit_price_basis === "BV" ? "đơn giá BHYT (chỉ có giá bệnh viện)" : typeof price !== "number" || !Number.isFinite(price) || price < 0 ? "đơn giá không hợp lệ" : "", l.pay_method && l.pay_method !== "1" ? "phương thức thanh toán phí dịch vụ" : "", rate === null ? "mức hưởng" : "", paid === null ? "tỷ lệ thanh toán" : "", qty === null || !Number.isFinite(qty) || qty <= 0 ? "số lượng không hợp lệ" : ""].filter(Boolean);
    if (ambiguous) missing.push("phân bổ số lượng giữa ngày ghép 2 và ngày ghép từ 3 người");
    if (fragmented) missing.push("phân bổ số lượng giữa các dòng giường liên tục của cùng người bệnh");
    const calculated = missing.length ? null : sl.reduce((n, h, i) => {
      const units = Math.min(1, qty! - i);
      return n + units * price! * rate! * Math.max(0, paid! - h.dc);
    }, 0);
    const refund = calculated !== null && Number.isSafeInteger(Math.round(calculated)) ? calculated : null;
    if (calculated !== null && refund === null) missing.push("kết quả tiền vượt giới hạn số an toàn");
    if (refund !== null && refund <= 0) continue; // bệnh viện đã đề nghị đúng tỷ lệ ghép
    const date = (d: number) => new Date(d).toISOString().slice(0, 10);
    out.push({
      line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "BED_SHARED_UNDERPAID_RATIO", issue_type: "KHAC", risk_level: "MEDIUM",
      item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff,
      amount_at_risk: refund === null ? null : Math.round(refund),
      description: `Mã giường ${l.bed_code} trùng > 4 giờ với người bệnh khác ${hits.length} ngày (${hits.slice(0, 5).map((h) => `${date(h.day)}: ghép ${h.n}`).join("; ")}${hits.length > 5 ? "; …" : ""}) nhưng thanh toán ${paid === null ? "(thiếu tỷ lệ)" : `${Math.round(paid * 100)}%`}; theo CV 644 chỉ ${sl.some((h) => h.n >= 3) ? "50% (ghép 2) hoặc 33% (ghép từ 3)" : "50% (ghép 2)"}. Dữ liệu BHYT chưa đủ xác định khoa còn giường trống. Đối chiếu sổ sử dụng giường cùng thời điểm, số giường thực kê theo kỳ hiệu lực và CV 644/KT251.${missing.length ? ` Chưa tính số tiền vì thiếu: ${missing.join(", ")}.` : ""}`,
    });
  }
  return out;
}

export const BED_MAX_PATIENTS_PER_DAY = 6;
/** Một mã giường trong ngày có trên 6 lượt người bệnh (CV 8216/BHXH-CĐBHYT, chỉ tiêu 2.2): số lượt phải phù hợp thực tế điều trị. Cảnh báo đối chiếu; cần ngày y lệnh (có hoặc không có giờ). */
export const BED_TURNOVER_MAX_SPAN_DAYS = 400;
export function runBedDailyTurnoverChecks(lines: ReviewLine[], isBedLine: (l: ReviewLine) => boolean, coverage?: BedCoverage, rec?: EvidenceRecorder, own?: OwnDays): FindingDraft[] {
  const cov = coverage ?? { considered: 0, missingPatient: 0, missingTime: 0, badQuantity: 0, assessed: 0 };
  const owned = (l: ReviewLine) => inOwn(own, l);
  const R = rec ?? new EvidenceRecorder(); const RT = "BED_DAILY_TURNOVER_OVER_6"; R.ran(RT);
  const groups = new Map<string, { patients: Set<string>; first: ReviewLine; fk: string; day: string }>();
  for (const l of lines) {
    if (!isBedLine(l) || !l.bed_code || !l.department || isFoldingBedCode(l.bed_code)) continue;
    const bedKey = physicalBedKey(l.bed_code, l.department);
    const startRaw = l.order_at ?? l.order_date, endRaw = l.result_at ?? l.result_date;
    if (owned(l)) cov.considered++;
    if (!bedKey) { if (owned(l)) cov.ambiguousBed = (cov.ambiguousBed ?? 0) + 1; if (owned(l)) R.noData(RT, "Mã giường không xác định được một giường vật lý"); continue; }
    if (!startRaw) { if (owned(l)) cov.missingTime++; if (owned(l)) R.noData(RT, "Dòng giường thiếu ngày"); continue; }
    if (l.quantity !== null && l.quantity !== undefined && !(l.quantity > 0)) { if (owned(l)) cov.badQuantity++; if (owned(l)) R.noData(RT, "Dòng giường số lượng ≤ 0"); continue; }
    const s = toWallMs(`${startRaw.slice(0, 10)}T00:00`), e = endRaw ? toWallMs(`${endRaw.slice(0, 10)}T00:00`) : s;
    if (s === null || e === null) { if (owned(l)) cov.missingTime++; if (owned(l)) R.noData(RT, "Ngày giường không hợp lệ"); continue; }
    const patient = l.patient_code?.trim().toLowerCase();
    if (!patient || /^(0+|unknown|null|undefined|n\/a|-)$/.test(patient)) { if (owned(l)) cov.missingPatient++; if (owned(l)) R.noData(RT, "Dòng giường thiếu mã người bệnh"); continue; }
    // Khoảng ngày bất thường (kết thúc < bắt đầu hoặc > 400 ngày) là lỗi dữ liệu: không đánh giá, không cắt âm thầm.
    if (e < s || (e - s) / DAY_MS > BED_TURNOVER_MAX_SPAN_DAYS) { if (owned(l)) cov.missingTime++; if (owned(l)) R.noData(RT, "Khoảng ngày giường bất thường"); continue; }
    if (owned(l)) cov.assessed++; if (owned(l)) R.ok(RT);
    for (let d = s; d <= e; d += DAY_MS) {
      const day = new Date(d).toISOString().slice(0, 10);
      const key = `${bedKey}|${day}`;
      // Dòng neo của phát hiện chọn xác định (nhỏ nhất theo ngày bắt đầu rồi line_id), không phụ thuộc thứ tự đầu vào/phân vùng.
      const lk = `${startRaw}|${l.line_id ?? ""}`;
      const g = groups.get(key) ?? { patients: new Set<string>(), first: l, fk: lk, day };
      if (lk < g.fk) { g.first = l; g.fk = lk; }
      g.patients.add(patient); groups.set(key, g);
    }
  }
  const out: FindingDraft[] = [];
  for (const g of groups.values()) {
    if (own && (g.day < own.from || g.day > own.to)) continue; // ngày thuộc phần khác
    if (g.patients.size <= BED_MAX_PATIENTS_PER_DAY) continue;
    const l = g.first;
    out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "BED_DAILY_TURNOVER_OVER_6", issue_type: "KHAC", risk_level: "LOW",
      item_code: l.item_code, item_name: l.item_name, order_date: g.day, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null,
      description: `Mã giường ${l.bed_code} ngày ${g.day} có ${g.patients.size} người bệnh (> ${BED_MAX_PATIENTS_PER_DAY}). Đối chiếu thực tế điều trị: giường ban ngày ghi theo từng ngày; giường kê thêm ghi ký tự T, không dùng chung một mã cho nhiều giường.` });
  }
  return out;
}
