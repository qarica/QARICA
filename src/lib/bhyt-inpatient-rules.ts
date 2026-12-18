import { allocateIntegral } from "./bhyt-excess";
import { isBedDayLine, nameKey, normDeptKey, type FindingDraft, type ReviewLine } from "./bhyt-review-engine";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { toWallMs } from "./bhyt-shared-bed";
import { execDeptOf, normGroup, tier1Amount } from "./bhyt-technique-dept";

// Chuyên đề giám định BHYT về TIỀN GIƯỜNG (Phụ lục 2) và TIỀN KHÁM nội/ngoại trú (Phụ lục 1, phần cần giờ/liên ca).
// Căn cứ: TT 39/2024/TT-BYT Điều 4b, 4c (giường nằm ghép, băng ca, nhiều khoa/ngày, khám bệnh); QĐ 3556/QĐ-BYT (TYLE_TT_DV, MA_GIUONG, SO_LUONG giường).
// Hàm thuần, không gắn với bệnh viện/năm: sức chứa giường lấy từ cấu hình (Mẫu 01) truyền vào; ngưỡng định mức là hằng số của văn bản dùng chung.
// Quy tắc nào thiếu cột cần thiết thì tự bỏ qua. Là cảnh báo "cần đối chiếu hồ sơ", không tự kết luận xuất toán.
export const INPATIENT_RULE_LABEL = {
  BED_STATISTICAL_EXCESS: "Giường thống kê thừa so với thời gian vào–ra viện",
  BED_SHORT_STAY: "Giường tính cho đợt nằm viện ≤ 4 giờ hoặc < 24 giờ",
  BED_FOLDING_FULL_PRICE: "Băng ca/giường gấp (mã K) tính nguyên giá",
  BED_MULTI_DEPT_DAY_OVER: "Nhiều khoa trong cùng một ngày: tiền giường vượt ½ giá khoa cao nhất + ½ giá khoa thấp nhất",
  BED_NO_CARE_DAY: "Ngày giường không có thuốc/DVKT trong ngày",
  BED_EARLY_DISCHARGE: "Ra viện trước 9 giờ vẫn tính giường ngày cuối",
  BED_SURGICAL_PRICE_BEFORE_SURGERY: "Giá giường ngoại khoa áp dụng trước ngày phẫu thuật (đang điều trị trước phẫu thuật)",
  BED_SURGICAL_PRICE_NO_PROCEDURE: "Giá giường ngoại khoa ở ca không có phẫu thuật, thủ thuật",
  BED_SURGICAL_PRICE_OVER_10_DAYS: "Giá giường ngoại khoa/bỏng áp dụng quá 10 ngày sau phẫu thuật (từ ngày 11 áp giá giường nội khoa)",
  BED_OVER_CAPACITY: "Số người nằm giường trong ngày vượt số giường thực kê (chưa tính nằm ghép)",
  BED_SHARED_UNDERPAID_RATIO: "Giường nằm ghép (CV 644) chưa tính 50%/33%",
  BED_DELIVERY_OVER_NORM: "Giường đẻ/mổ lấy thai vượt định mức ngày",
  EXAM_IN_INPATIENT_WARD: "Công khám tính tại khoa điều trị nội trú hoặc sau thời điểm nhập viện nội trú",
  EXAM_EMERGENCY_ADMIT: "Công khám tính cho người bệnh vào thẳng cấp cứu/hồi sức",
  EXAM_PICKUP_ONLY: "Công khám tính khi chỉ nhận thuốc theo hẹn",
  EXAM_OVER_CAPACITY: "Công khám vượt 65 lượt/ngày/bác sĩ (từ lượt 66 chỉ 50%)",
  EXAM_AFTER_INPATIENT: "Công khám ngoại trú ngay sau đợt nội trú",
} as const;
export type InpatientRuleCode = keyof typeof INPATIENT_RULE_LABEL;

/** TT 39/2024/TT-BYT hiệu lực 01/01/2025 (Điều 2 khoản 1); khoản 4: khám/vào viện trước ngày đó áp dụng văn bản cũ. */
export const TT39_EFFECTIVE = "2025-01-01";
export const isBeforeTT39 = (day: string | null | undefined): boolean => !!day && /^\d{4}-\d{2}-\d{2}/.test(day) && day.slice(0, 10) < TT39_EFFECTIVE;
const TT39_GATED = new Set(["BED_STATISTICAL_EXCESS", "BED_SHORT_STAY", "BED_MULTI_DEPT_DAY_OVER", "BED_FOLDING_FULL_PRICE", "BED_SURGICAL_PRICE_OVER_10_DAYS", "BED_SURGICAL_PRICE_BEFORE_SURGERY", "BED_SURGICAL_PRICE_NO_PROCEDURE", "EXAM_EMERGENCY_ADMIT", "EXAM_IN_INPATIENT_WARD"]);
/** Bộ ghi bằng chứng cho ca trước 01/01/2025: các quy tắc dựa TT 39 ghi "thiếu tham chiếu (văn bản cũ chưa nạp)", không ghi đạt. */
const gateLegacyRecorder = (real: EvidenceRecorder): EvidenceRecorder => {
  const why = "Vào viện trước 01/01/2025: áp dụng văn bản trước TT 39/2024 (Điều 2 khoản 4), chưa đọc nên không kết luận";
  const g = (c: string) => TT39_GATED.has(c);
  return { ran: (...c: string[]) => real.ran(...c), ok: (c: string, n = 1) => (g(c) ? real.noRef(c, why, n) : real.ok(c, n)), noData: (c: string, r: string, n = 1) => (g(c) ? real.noRef(c, why, n) : real.noData(c, r, n)),
    noRef: (c: string, r: string, n = 1) => real.noRef(c, g(c) ? why : r, n), skip: (c: string, r: string, n = 1) => real.skip(c, r, n) } as unknown as EvidenceRecorder;
};
export const MAX_EXAMS_PER_DOCTOR_DAY = 65;
export const NORMAL_DELIVERY_BED_DAYS = 3;
export const CESAREAN_BED_DAYS = 7;

import { isBedGroup, isProcedureGroup, isSurgeryGroup, maNhomKind, MA_NHOM_TABLE } from "./bhyt-ma-nhom";
import { isFoldingBedCode } from "./bhyt-bed-code";
const isCareGroup = (g: unknown) => { const k = maNhomKind(g); return k === "DRUG" || k === "PROCEDURE" || k === "LAB" || k === "IMAGING" || k === "FUNCTIONAL"; };
const careKindsKnown = () => Object.values(MA_NHOM_TABLE).some((e) => e.kind === "DRUG") && Object.values(MA_NHOM_TABLE).some((e) => e.kind === "PROCEDURE");
export type InpatientCtx = { /** Lý do khi file chỉ gồm một phần dòng của mỗi ca (lô BHXH nêu sai sót): quy tắc dựa trên "ca không có dòng X" không đánh giá được. */ partialCases?: string | null; bedsByDept?: Map<string, number>; /** Số giường thực kê của khoa tại một ngày (theo kỳ hiệu lực); ưu tiên hơn bedsByDept. null = chưa có cấu hình tại ngày đó. */ bedsAt?: (deptKey: string, day: string) => number | null; /** Chỉ đánh giá công suất cho các ngày trong [from,to] (cửa sổ ngày khi khoa quá lớn để gửi một lượt; các cửa sổ không chồng ngày sở hữu). */ ownDays?: { from: string; to: string }; /** Tên khoa (chữ thường) là Khoa Khám bệnh. */ examDepartments?: Set<string> };

const nonnegative = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const amountOf = (l: ReviewLine): number | null => {
  if (l.amount !== null && l.amount !== undefined) return nonnegative(l.amount) ? l.amount : null;
  if (!nonnegative(l.unit_price) || !nonnegative(l.quantity) || l.quantity <= 0) return null;
  const a = l.unit_price * l.quantity;
  return nonnegative(a) ? a : null;
};
export const isBed = (l: ReviewLine) => isBedDayLine(l) || isBedGroup(l.group_code);
// Thiếu tỷ lệ thanh toán / số lượng thì KHÔNG mặc định 100% / 1: trả null để quy tắc tự quyết (không tính tiền hoặc không kết luận).
const ratio = (l: ReviewLine): number | null => nonnegative(l.pay_ratio) && l.pay_ratio <= 100 ? l.pay_ratio / 100 : null;
const bedQtyKnown = (l: ReviewLine): number | null => { const r = ratio(l); return !nonnegative(l.quantity) || r === null ? null : l.quantity * r; };
// Số lượng để đếm: thiếu tỷ lệ thì dùng số lượng gốc (cận trên, chỉ để cảnh báo đối chiếu, không dùng tính tiền).
const bedQty = (l: ReviewLine) => (l.quantity !== null && l.quantity !== undefined && Number.isFinite(l.quantity) && l.quantity > 0 ? l.quantity : 0) * (ratio(l) ?? 1); // thiếu số lượng: cận dưới 0 (không tự điền 1); thiếu tỷ lệ: theo QĐ 3556 "còn lại ghi 100"
/** Khoa đặt giường thực tế (mục 2.6): máy chủ tính `bed_department`; dòng dựng tay không có thì dùng `department`. */
const bedDeptOf = (l: ReviewLine) => (l.bed_department !== undefined ? l.bed_department : l.department);
export const isExam = (l: ReviewLine) => /^kham\b/.test(nameKey(l.item_name ?? ""));
const dayOf = (v: string | null | undefined): string | null => {
  const d = v?.slice(0, 10);
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d ? d : null;
};
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
// Bộ quy tắc v2.1: chuẩn 3556 không còn ký tự K trong MA_GIUONG → nhận diện thêm bằng tên dịch vụ giường ("băng ca", "giường gấp").
const FOLDING_BED_NAME = /\b(bang ca|giuong gap)\b/;
const isFoldingBed = (l: ReviewLine) => isFoldingBedCode(l.bed_code) || FOLDING_BED_NAME.test(nameKey(l.item_name ?? ""));
const mk = (l: ReviewLine, rule_code: InpatientRuleCode, risk: FindingDraft["risk_level"], description: string, amount: number | null = amountOf(l)): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "KHAC", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amount, description,
});
const money = (n: number) => Math.round(n);

// Nhiều dòng XML3 cùng khoa có thể chồng giờ. Chỉ đếm mỗi phút một lần trong ngày.
function departmentMinutes(rows: ReviewLine[], day: string): number | null {
  const midnight = Date.parse(day + "T00:00:00Z");
  const spans: [number, number][] = [];
  for (const row of rows) {
    const start = toWallMs(row.order_at), end = toWallMs(row.result_at);
    if (start === null || end === null || end <= start) return null;
    spans.push([Math.max(start, midnight), Math.min(end, midnight + 86400000)]);
  }
  let until = midnight, total = 0;
  for (const [start, end] of spans.sort(([a], [b]) => a - b)) {
    total += Math.max(0, end - Math.max(start, until));
    until = Math.max(until, end);
  }
  return total / 60000;
}

/** Hợp các khoảng order_at→result_at (mỗi phút tính một lần, không cắt theo ngày); null nếu bất kỳ dòng thiếu/sai giờ. */
function unionMinutes(rows: ReviewLine[]): number | null {
  const spans: [number, number][] = [];
  for (const r of rows) { const a = toWallMs(r.order_at), b = toWallMs(r.result_at); if (a === null || b === null || b <= a) return null; spans.push([a, b]); }
  let until = -Infinity, total = 0;
  for (const [a, b] of spans.sort(([x], [y]) => x - y)) { total += Math.max(0, b - Math.max(a, until)); until = Math.max(until, b); }
  return total / 60000;
}

export function runInpatientChecks(lines: ReviewLine[], ctx: InpatientCtx = {}, rec?: EvidenceRecorder): FindingDraft[] {
  const RR = rec ?? new EvidenceRecorder();
  let R: EvidenceRecorder = RR;
  R.ran(...Object.keys(INPATIENT_RULE_LABEL));
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }

  for (const group of byCase.values()) {
    // TT 39/2024 Điều 2 khoản 4: người bệnh vào viện trước 01/01/2025 (kể cả ra viện sau đó) thanh toán theo văn bản cũ (chưa đọc) → quy tắc dựa Điều 4b/4c không kết luận.
    const stayStart = dayOf(group.map((l) => l.admit_at ?? l.admit_date).find(Boolean)) ?? ([...group.map((l) => dayOf(l.order_date)).filter((d): d is string => !!d)].sort()[0] ?? null);
    const legacy = isBeforeTT39(stayStart);
    const startLen = out.length;
    R = legacy ? gateLegacyRecorder(RR) : RR;
    const beds = group.filter(isBed);
    const first = group[0];
    const emergencyExamLines = new Set<ReviewLine>();
    const admitAt = group.map((l) => l.admit_at ?? l.admit_date).find(Boolean) ?? null;
    const dischargeAt = group.map((l) => l.discharge_at ?? l.discharge_date).find(Boolean) ?? null;
    const start = toWallMs(admitAt), end = toWallMs(dischargeAt);
    const rawStay = start !== null && end !== null ? (end - start) / 60000 : null;
    const stayMin = nonnegative(rawStay) ? rawStay : null;
    const bedTotal = beds.reduce((n, l) => n + bedQty(l), 0);
    // Raw billed quantities are distinct from price-weighted day equivalents. Multiple departments on the same day can legitimately have separate rows.
    const rawBedTotal = beds.reduce((n, l) => n + (nonnegative(l.quantity) ? l.quantity : 0), 0);
    const rawQtyKnown = beds.every(l => nonnegative(l.quantity));
    const prices = beds.map((l) => l.unit_price).filter((p): p is number => nonnegative(p) && p > 0);
    const mixedPrice = new Set(prices).size > 1;
    const priceNote = mixedPrice ? " Các dòng giường có đơn giá khác nhau, cần đối chiếu từng dòng." : "";
    // Tiền chỉ tính được khi mọi dòng giường đều có số lượng và tỷ lệ thanh toán.
    const bedRatiosKnown = beds.every((l) => bedQtyKnown(l) !== null && nonnegative(l.unit_price) && l.unit_price > 0);
    const ratioNote = bedRatiosKnown ? "" : " Thiếu số lượng hoặc tỷ lệ thanh toán hoặc đơn giá hợp lệ nên chưa tính số tiền.";

    if (beds.length) {
      const surgeryRows = group.filter(l => isSurgeryGroup(l.group_code));
      // Không bỏ qua một lần mổ chưa rõ ngày vì có thể làm sai cả mốc đầu và mốc gần nhất.
      const dates = surgeryRows.map(l => dayOf(l.exec_date ?? l.exec_at ?? l.order_date));
      const surgeryDates = dates.every((d): d is string => d !== null) ? dates.sort() : [];
      const confirmedDates = surgeryRows.every(l => /^phau thuat\b/.test(nameKey(l.item_name ?? "")))
        ? surgeryDates : [];
      const surgicalBeds = beds.filter(l => dayOf(l.order_date) && /(ngoai khoa|\bbong\b)/.test(nameKey(l.item_name ?? "")) && !isFoldingBed(l))
        .sort((a, b) => a.order_date!.localeCompare(b.order_date!));
      if (!dayOf(admitAt) || !dayOf(dischargeAt) || dayOf(admitAt)! > dayOf(dischargeAt)!) R.noData("BED_STATISTICAL_EXCESS", "Ca thiếu hoặc sai thứ tự ngày vào/ra viện");
      if (stayMin === null) R.noData("BED_SHORT_STAY", "Ca thiếu giờ vào/ra viện để tính thời gian nằm"); else R.ok("BED_SHORT_STAY");
      if (!dischargeAt || dischargeAt.length <= 10) R.noData("BED_EARLY_DISCHARGE", "Thiếu giờ ra viện"); else R.ok("BED_EARLY_DISCHARGE");
      for (const l of beds) if (isFoldingBed(l)) { if (ratio(l) === null) R.noData("BED_FOLDING_FULL_PRICE", "Dòng băng ca thiếu hoặc sai tỷ lệ thanh toán"); else R.ok("BED_FOLDING_FULL_PRICE"); }
      if (!(careKindsKnown() && group.some((l) => l.group_code))) R.noRef("BED_NO_CARE_DAY", "Chưa nạp bảng MA_NHOM hoặc file thiếu mã nhóm để xác định thuốc/DVKT"); else R.ok("BED_NO_CARE_DAY");
      {
        const sb = beds.filter((l) => /(ngoai khoa|\bbong\b)/.test(nameKey(l.item_name ?? "")) && !isFoldingBed(l));
        const classified0 = group.some((l) => !!l.group_code && maNhomKind(l.group_code) !== "UNKNOWN");
        for (const l of sb) {
          for (const code of ["BED_SURGICAL_PRICE_OVER_10_DAYS", "BED_SURGICAL_PRICE_BEFORE_SURGERY"]) {
            if (!dayOf(l.order_date)) R.noData(code, "Thiếu hoặc sai ngày y lệnh giường");
            else if (!surgeryDates.length) R.noData(code, "Thiếu ngày mổ hợp lệ hoặc mổ ở nơi khác");
            else if (code === "BED_SURGICAL_PRICE_OVER_10_DAYS" && !confirmedDates.length) R.noData(code, "Cần xác minh loại phẫu thuật và ngày mổ gần nhất");
            else R.ok(code);
          }
          if (ctx.partialCases) R.noData("BED_SURGICAL_PRICE_NO_PROCEDURE", ctx.partialCases);
          else if (!classified0) R.noRef("BED_SURGICAL_PRICE_NO_PROCEDURE", "Chưa xác định được nhóm dịch vụ của ca (thiếu MA_NHOM)"); else R.ok("BED_SURGICAL_PRICE_NO_PROCEDURE");
        }
        const nm = group.map((l) => nameKey(l.item_name ?? "")).join(" | ");
        if (/(mo|phau thuat) lay thai/.test(nm) || /(do de|de) thuong|de thuong/.test(nm)) R.ok("BED_DELIVERY_OVER_NORM");
      }

      // GIƯ17: TT 39/2024 Điều 4c khoản 1: số ngày điều trị = ngày ra − ngày vào (tối thiểu 1 ngày nếu nằm 4–24 giờ); chỉ được +1 khi người bệnh tử vong, nặng xin về
      // (KET_QUA_DTRI 4/5/6) hoặc chuyển tuyến (MA_LOAI_RV 2). File không có cả hai cột này thì chưa biết trường hợp nào → giữ ngưỡng nới (+1) để không báo sai.
      if (dayOf(admitAt) && dayOf(dischargeAt) && dayOf(admitAt)! <= dayOf(dischargeAt)!) {
        // Không chọn mã đầu tiên khi các dòng XML của cùng lượt mâu thuẫn.
        const results = new Set(group.map(l => l.treat_result?.trim()).filter(Boolean));
        const types = new Set(group.map(l => l.discharge_type?.trim()).filter(Boolean));
        const result = [...results][0] ?? "";
        const dtype = [...types][0] ?? "";
        const known = results.size === 1 && types.size === 1 && /^[1-6]$/.test(result) && /^[1-5]$/.test(dtype);
        // Điều 4c khoản 1a: tử vong; nặng xin về; chuyển cơ sở khác (MA_LOAI_RV 2 = theo yêu cầu chuyên môn, 5 = theo yêu cầu người bệnh — cả hai đều là chuyển cơ sở).
        const plusOne = known && (/^[456]$/.test(result) || dtype === "2" || dtype === "5");
        const diff = diffDays(dayOf(admitAt)!, dayOf(dischargeAt)!);
        // Chưa biết KET_QUA_DTRI/MA_LOAI_RV: chỉ báo khi vượt cả mức nới +1 (vượt cả hai cách tính); phần nằm giữa diff và diff+1 là "chưa đánh giá được".
        const cap = !known || plusOne ? diff + 1 : Math.max(1, diff);
        const rule = !known ? "chưa đủ dữ liệu kết quả điều trị và loại ra viện, chỉ báo khi vượt cả mức +1 (ngày ra − ngày vào + 1)" : plusOne ? "ngày ra − ngày vào + 1 (tử vong/nặng xin về/chuyển tuyến)" : "ngày ra − ngày vào (TT 39/2024 Điều 4c khoản 1b)";
        if (!rawQtyKnown) R.noData("BED_STATISTICAL_EXCESS", "Thiếu số lượng ngày giường");
        else if (!known && rawBedTotal > Math.max(1, diff) && rawBedTotal <= cap + 1e-9)
          R.noData("BED_STATISTICAL_EXCESS", "Thiếu hoặc mâu thuẫn mã kết quả điều trị/loại ra viện để xét cộng ngày");
        else R.ok("BED_STATISTICAL_EXCESS");
        if (rawBedTotal > cap + 1e-9) out.push(mk(beds[0], "BED_STATISTICAL_EXCESS", "LOW", `Tổng số lượng giường ${rawBedTotal} (không nhân tỷ lệ), vượt ngưỡng sàng lọc ${rule} = ${cap}. Đối chiếu ngày thực tế, các dòng chuyển khoa/ghép giường và điều kiện cộng ngày; không suy ra tiền giảm trừ từ số lượng.${priceNote}${ratioNote}`, null));
      }
      // Chuyển khoa trong ngày (TT 39/2024 Điều 4c khoản 2; QĐ 3556 trường TYLE_TT_DV): người bệnh nằm ≥ 2 khoa trong cùng một ngày → mỗi khoa ½ ngày
      // (≥ 3 khoa: trung bình giá khoa cao nhất và thấp nhất có thời gian > 4 giờ). Tức tổng tiền giường của ngày ≤ ½·(giá cao nhất + giá thấp nhất).
      // Chỉ xét ngày mà MỌI dòng giường trong ngày đều có số lượng ≤ 1, đơn giá, số lượng và tỷ lệ TT (không đoán dòng nhiều ngày; thiếu dữ liệu → không kết luận).
      // Ngày dòng giường = NGAY_YL (QĐ 3556: ghi theo ngày bắt đầu dùng giường/ngày đổi khoa). Điều kiện "> 4 giờ" ở khoa chưa biết giờ → cảnh báo đối chiếu, mức thấp.
      {
        const byDay = new Map<string, ReviewLine[]>();
        for (const l of beds) { const d = dayOf(l.order_at ?? l.order_date); if (d) byDay.set(d, [...(byDay.get(d) ?? []), l]); }
        for (const [day, ls] of byDay) {
          const depts = new Set(ls.map((l) => (l.department ? normDeptKey(l.department) : "")).filter(Boolean));
          if (depts.size < 2) continue;
          const usable = ls.every(l => l.department && normDeptKey(l.department) && nonnegative(l.unit_price)
            && l.unit_price > 0 && bedQtyKnown(l) !== null && (l.quantity ?? 0) <= 1 && !isFoldingBed(l));
          if (!usable) {
            R.noData("BED_MULTI_DEPT_DAY_OVER", "Kiểm tra khoa, đơn giá, số lượng, tỷ lệ và loại giường", ls.length);
            continue;
          }
          const byDept = new Map<string, ReviewLine[]>();
          for (const l of ls) {
            const key = normDeptKey(l.department ?? "");
            const rows = byDept.get(key) ?? [];
            rows.push(l);
            byDept.set(key, rows);
          }
          const per = new Map<string, { price: number; mins: number | null }>();
          for (const [key, rows] of byDept) {
            per.set(key, { price: Math.max(...rows.map(l => l.unit_price!)), mins: departmentMinutes(rows, day) });
          }
          const missingTime = per.size >= 3 && [...per.values()].some(v => v.mins === null);
          if (missingTime) R.noData("BED_MULTI_DEPT_DAY_OVER", "Thiếu thời gian nằm theo khoa", ls.length);
          else R.ok("BED_MULTI_DEPT_DAY_OVER", ls.length);
          const all = [...per.values()];
          const allowedOf = (set: { price: number }[]) => (Math.max(...set.map((x) => x.price)) + Math.min(...set.map((x) => x.price))) / 2;
          const claimed = ls.reduce((n, l) => n + l.unit_price! * bedQtyKnown(l)!, 0);
          // For ≥3 departments, evaluate only the eligible departments before comparing the ceiling.
          if (per.size === 2 && claimed <= allowedOf(all) + 1) continue;
          // 2 khoa: mỗi khoa ½ ngày (không điều kiện giờ). ≥ 3 khoa: chỉ khoa nằm > 4 giờ được xét giá cao nhất/thấp nhất; chưa biết giờ → chặn dưới chắc chắn, không tính tiền khi chưa đủ điều kiện.
          let amount: number | null = null; let note = "";
          if (per.size === 2) amount = claimed - allowedOf(all);
          else {
            const known = all.filter((x) => x.mins !== null && x.mins > 240); const unk = all.filter((x) => x.mins === null);
            if (!unk.length) {
              if (!known.length) continue;
              const al = allowedOf(known);
              if (claimed <= al + 1) continue;
              amount = claimed - al;
            } else {
              // Thiếu giờ: xét trần cao nhất có thể và giá toàn bộ khoa, không phân bổ tiền.
              const highest = Math.max(...unk.map(x => x.price));
              const hi = known.length ? Math.max(allowedOf(known), allowedOf([...known, { price: highest }])) : highest;
              if (claimed <= hi + 1 && claimed <= allowedOf(all) + 1) continue;
              note = " Chưa xác định được khoa nào nằm > 4 giờ (thiếu giờ bắt đầu/kết thúc) nên chưa tính tiền nguy cơ; cần đối chiếu thời gian nằm từng khoa.";
            }
          }
          const msgOf = (extra: string) => `Ngày ${day} người bệnh có giường ở ${depts.size} khoa; tiền giường đề nghị ${money(claimed)} ${amount === null ? "cần đối chiếu với" : "lớn hơn"} mức tối đa theo TT 39/2024 Điều 4c khoản 2 (2 khoa: ½ ngày mỗi khoa; ≥ 3 khoa: trung bình giá khoa cao nhất và thấp nhất có thời gian nằm > 4 giờ; QĐ 3556 TYLE_TT_DV).${note}${extra}`;
          const lineKey = (l: ReviewLine, i: number) => l.line_id ?? `${normDeptKey(l.department ?? "")}|${l.item_code}|${i}`;
          const anchor = [...ls].sort((x, y) => (lineKey(x, 0) < lineKey(y, 0) ? -1 : lineKey(x, 0) > lineKey(y, 0) ? 1 : 0))[0];
          if (amount === null) out.push(mk(anchor, "BED_MULTI_DEPT_DAY_OVER", "LOW", msgOf(""), null));
          else {
            // Văn bản gốc (QĐ 3556 TYLE_TT_DV; TT 39/2024 Điều 4c khoản 2): khoa giá CAO NHẤT và THẤP NHẤT mỗi khoa 0,5 ngày, khoa khác 0; mức tối đa của NGÀY = ½(cao nhất + thấp nhất)
            // (≥ 3 khoa: chỉ trong các khoa nằm > 04 giờ). Số tiền duy nhất có căn cứ là TỔNG vượt của ngày = đề nghị − mức tối đa (không bù trừ ngầm giữa khoa, không nhân đôi).
            // Phân bổ về dòng chỉ để gắn vào dòng nguồn: (1) trọng số khoa = phần thành tiền vượt mức được phép của khoa (nếu xác định được khoa cao/thấp nhất), ngược lại thành tiền;
            // (2) trong khoa chia theo thành tiền dòng; làm tròn phần dư theo phần lẻ giảm dần, hòa theo khóa dòng; tổng = tổng phần vượt, mỗi dòng ≤ thành tiền dòng, không phụ thuộc thứ tự dòng.
            const lineAmt = (l: ReviewLine) => l.unit_price! * bedQtyKnown(l)!;
            const deptKey = (l: ReviewLine) => normDeptKey(l.department ?? "");
            const deptClaim = new Map<string, number>(); for (const l of ls) deptClaim.set(deptKey(l), (deptClaim.get(deptKey(l)) ?? 0) + lineAmt(l));
            // khoa được hưởng mức tối đa (xác định được) và mức được phép của từng khoa
            let allowedDept: Map<string, number> | null = null;
            {
              const cand = [...per.entries()].filter(([, v]) => per.size === 2 || (v.mins !== null && v.mins > 240));
              const unkn = [...per.values()].some((v) => v.mins === null);
              if ((per.size === 2 || !unkn) && cand.length) {
                const sorted = cand.sort((x, y) => y[1].price - x[1].price || (x[0] < y[0] ? -1 : 1));
                allowedDept = new Map(); for (const [k] of cand) allowedDept.set(k, 0);
                if (sorted.length === 1) allowedDept.set(sorted[0][0], sorted[0][1].price);
                else { allowedDept.set(sorted[0][0], sorted[0][1].price / 2); allowedDept.set(sorted[sorted.length - 1][0], (allowedDept.get(sorted[sorted.length - 1][0]) ?? 0) + sorted[sorted.length - 1][1].price / 2); }
                for (const k of per.keys()) if (!allowedDept.has(k)) allowedDept.set(k, 0);
              }
            }
            const dKeys = [...deptClaim.keys()].sort();
            const dAlloc = allocateIntegral(amount, dKeys.map((k) => ({ key: k, weight: allowedDept ? Math.max(0, deptClaim.get(k)! - (allowedDept.get(k) ?? 0)) : deptClaim.get(k)!, cap: deptClaim.get(k)! })));
            if (!dAlloc) out.push(mk(anchor, "BED_MULTI_DEPT_DAY_OVER", "LOW", msgOf(" Không phân bổ được số tiền về từng dòng (mâu thuẫn số liệu) nên chưa tính tiền."), null));
            else {
              const note2 = " Tổng phần vượt của ngày tính theo văn bản; số tiền từng dòng là phân bổ để đối chiếu (không phải phần bị từ chối riêng của dòng đó).";
              const allocated: FindingDraft[] = [];
              let failed = false;
              for (const [di, k] of dKeys.entries()) {
                const lines = ls.map((l, i) => ({ l, i })).filter(({ l }) => deptKey(l) === k);
                const la = allocateIntegral(dAlloc[di], lines.map(({ l, i }) => ({ key: lineKey(l, i), weight: lineAmt(l), cap: lineAmt(l) })));
                if (!la) { failed = true; break; }
                lines.forEach(({ l }, j) => { if (la[j] > 0) allocated.push(mk(l, "BED_MULTI_DEPT_DAY_OVER", "MEDIUM", msgOf(note2), la[j])); });
              }
              if (failed) out.push(mk(anchor, "BED_MULTI_DEPT_DAY_OVER", "LOW", msgOf(" Không phân bổ được về dòng."), null));
              else for (const finding of allocated) out.push(finding);
            }
          }
        }
      }
      // GIƯ19: ≤ 4 giờ trừ toàn bộ tiền giường; > 4 giờ và < 24 giờ chỉ tính 01 giường.
      if (stayMin !== null) {
        if (stayMin <= 240) { if (!rawQtyKnown || rawBedTotal > 0) out.push(mk(beds[0], "BED_SHORT_STAY", "MEDIUM", `Nằm viện ${Math.floor(stayMin / 60)} giờ ${stayMin % 60} phút (≤ 4 giờ) nhưng có dòng giường. Đối chiếu loại KCB, thời gian thực tế và giá đề nghị quỹ.`, null)); }
        else if (stayMin < 1440 && rawBedTotal > 1 + 1e-9) out.push(mk(beds[0], "BED_SHORT_STAY", "LOW", `Nằm viện ${Math.floor(stayMin / 60)} giờ ${stayMin % 60} phút (< 24 giờ), tổng số lượng giường ${rawBedTotal}; đối chiếu chuyển khoa và tỷ lệ thanh toán. Chưa xác định tiền giảm trừ.`, null));
      }
      // GIƯ20: ra viện trước 9 giờ nhưng vẫn tính giường ngày cuối (ngày y lệnh thuốc/DVKT cuối không phải ngày ra).
      if (dischargeAt && dischargeAt.length > 10 && dischargeAt.slice(11, 16) < "09:00") {
        const dd = dayOf(dischargeAt)!;
        const lastCare = group.filter((l) => !isBed(l) && l.order_date).map((l) => l.order_date!).sort().pop();
        const lastBed = beds.map((l) => l.order_date).filter(Boolean).sort().pop();
        if (lastCare && lastBed && lastBed >= dd && lastCare < dd) out.push(mk(beds[0], "BED_EARLY_DISCHARGE", "LOW", `Ra viện ${dischargeAt.slice(11, 16)} (trước 09:00), ngày y lệnh thuốc/DVKT cuối là ${lastCare} nhưng vẫn tính giường đến ${lastBed}.`, null));
      }
      // GIƯ25: băng ca/giường gấp mã K thanh toán 50% (TT 39/2024 Điều 4c khoản 13; QĐ 3556 TYLE_TT_DV ghi 50).
      // Mọi tỷ lệ trên 50% đều là đề nghị vượt, không chỉ 100%. THANH_TIEN_BH đã nhân TYLE_TT_DV nên phần vượt = thành tiền × (tỷ lệ − 50%) / tỷ lệ.
      for (const l of beds.filter((x) => isFoldingBed(x) && (ratio(x) ?? 0) > 0.5)) {
        const r = ratio(l)!;
        const over = l.amount_basis === "BH" && nonnegative(l.amount) ? money(l.amount * (r - 0.5) / r) || null : null;
        out.push(mk(l, "BED_FOLDING_FULL_PRICE", "MEDIUM", `${isFoldingBedCode(l.bed_code) ? `Mã giường ${l.bed_code}` : `Dịch vụ giường "${l.item_name ?? l.item_code}"`} (băng ca/giường gấp) thanh toán ${l.pay_ratio}%, phải là 50% (QĐ 3556 trường TYLE_TT_DV; TT 39/2024 Điều 4c khoản 13).`, over));
      }
      // GIƯ15: số ngày giường không quá số ngày có y lệnh thuốc/DVKT (chỉ khi file có mã nhóm).
      // Chỉ xét khi bảng MA_NHOM xác định được nhóm thuốc/DVKT (hiện chưa nạp → không kết luận, không dùng tập mã tự đặt).
      if (careKindsKnown() && group.some((l) => l.group_code)) {
        const careDays = new Set(group.filter((l) => !isBed(l) && l.group_code && isCareGroup(l.group_code) && l.order_date).map((l) => l.order_date!));
        if (careDays.size && bedTotal > careDays.size + 1e-9) out.push(mk(beds[0], "BED_NO_CARE_DAY", "MEDIUM", `Đề nghị ${bedTotal} ngày giường nhưng chỉ có ${careDays.size} ngày có y lệnh thuốc/DVKT.${priceNote}${ratioNote}`, null));
      }
      // TT 39/2024 Điều 4c khoản 3: giá ngày giường ngoại khoa, bỏng chỉ áp dụng tối đa 10 ngày sau phẫu thuật (kể cả khi chuyển sang khoa nội); từ ngày thứ 11 áp mức giá giường nội khoa.
      // Cách đếm "ngày thứ 11" (ngày mổ là ngày 0 hay ngày 1) văn bản không nêu → chỉ cảnh báo từ ngày mổ + 11 (chắc chắn quá 10 ngày theo cả hai cách đếm). Không tính tiền (không biết giá giường nội khoa của cơ sở).
      // Ca chuyển từ cơ sở khác (mổ trước khi chuyển đến) không có dòng phẫu thuật trong file → không kết luận. Phân loại phẫu thuật dựa MA_NHOM = phẫu thuật (nguồn thứ cấp, chưa đối chiếu PL3 QĐ 5937).
      {
        const surgeries = confirmedDates;
        if (surgeries.length && surgicalBeds.length) {
          const late = surgicalBeds.filter((l) => { const s0 = [...surgeries].reverse().find((d) => d <= l.order_date!); return !!s0 && l.order_date! >= addDays(s0, 11); });
          if (late.length) out.push(mk(late[0], "BED_SURGICAL_PRICE_OVER_10_DAYS", "LOW", `Có ${late.length} dòng giá ngày giường ngoại khoa/bỏng từ ngày thứ 11 sau phẫu thuật (phẫu thuật gần nhất ${[...surgeries].reverse().find((d) => d <= late[0].order_date!)}; dòng đầu ngày ${late[0].order_date}). Từ ngày thứ 11 áp dụng giá giường nội khoa của khoa tương ứng (TT 39/2024 Điều 4c khoản 3). Khi thiếu ngày thực hiện, mốc tạm tính theo ngày chỉ định. Đối chiếu ngày phẫu thuật thực tế, đợt phẫu thuật mới và khoa điều trị.`, null));
        }
      }
      // TT 39/2024 Điều 4c khoản 14: đã có chỉ định phẫu thuật nhưng chưa đủ điều kiện mổ, phải điều trị trước → trong thời gian đó áp giá giường nội khoa.
      // Chỉ cảnh báo dòng giường ngoại khoa có ngày y lệnh TRƯỚC ngày phẫu thuật đầu tiên (MA_NHOM 8) trong file; không tính tiền (không biết giá giường nội khoa của cơ sở). Ca mổ ở cơ sở khác trước đó: mô tả nêu để đối chiếu.
      {
        const surgDates = surgeryDates;
        const surgBeds = surgicalBeds;
        if (surgDates.length && surgBeds.length) {
          const early = surgBeds.filter((l) => l.order_date! < surgDates[0]);
          if (early.length) out.push(mk(early[0], "BED_SURGICAL_PRICE_BEFORE_SURGERY", "LOW", `Có ${early.length} dòng giá giường ngoại khoa/bỏng trước ngày phẫu thuật đầu tiên trong file (${surgDates[0]}; dòng đầu ngày ${early[0].order_date}). Thời gian điều trị trước phẫu thuật áp giá giường nội khoa (TT 39/2024 Điều 4c khoản 14). Khi thiếu ngày thực hiện, mốc tạm tính theo ngày chỉ định. Người bệnh có thể đã được mổ ở cơ sở khác trước đó (khi đó giá ngoại khoa còn hiệu lực tối đa 10 ngày).`, null));
        }
        // Giường ngoại khoa nhưng ca không có phẫu thuật/thủ thuật nào (khi file có mã nhóm của ca): ngoại lệ — mổ ở cơ sở khác rồi chuyển đến (khoản 3 vẫn cho giá ngoại khoa tối đa 10 ngày).
        const classified = group.some((l) => !!l.group_code && maNhomKind(l.group_code) !== "UNKNOWN");
        const anyProc = group.some((l) => isProcedureGroup(l.group_code));
        if (!ctx.partialCases && surgBeds.length && classified && !anyProc) out.push(mk(surgBeds[0], "BED_SURGICAL_PRICE_NO_PROCEDURE", "LOW", `Có ${surgBeds.length} dòng giá giường ngoại khoa/bỏng nhưng ca không có dòng phẫu thuật hoặc thủ thuật (MA_NHOM 8/18). Đối chiếu: mổ ở cơ sở khác rồi chuyển đến thì giá ngoại khoa còn áp dụng tối đa 10 ngày sau mổ (TT 39/2024 Điều 4c khoản 3); ngoài ra áp giá giường nội khoa.`, null));
      }
      // GIƯ10/11: định mức giường đẻ thường 3 ngày, mổ lấy thai 7 ngày.
      const names = group.map((l) => nameKey(l.item_name ?? "")).join(" | ");
      const cesarean = /(mo|phau thuat) lay thai/.test(names);
      const normal = !cesarean && /(do de|de) thuong|de thuong/.test(names);
      const norm = cesarean ? CESAREAN_BED_DAYS : normal ? NORMAL_DELIVERY_BED_DAYS : null;
      if (norm && bedTotal > norm + 1e-9) out.push(mk(beds[0], "BED_DELIVERY_OVER_NORM", "LOW", `${cesarean ? "Mổ lấy thai" : "Đẻ thường"} có ${bedTotal} ngày giường, định mức ${norm} ngày.${priceNote}${ratioNote}`, null));
    }

    // PL1 — khám trong đợt nội trú.
    // Nguyên tắc bằng chứng: finding (FAIL/REVIEW) luôn đi kèm R.ok (đã kết luận "cần đối chiếu"); thiếu dữ liệu → R.noData và KHÔNG phát finding.
    // Tên khoa KHÔNG phải bằng chứng đã/chưa đăng ký khám (QĐ 3556 không có trường luồng đăng ký) → không dùng để bỏ qua hay xác nhận; mọi ca còn lại là REVIEW, không tính tiền.
    const exams = group.filter(isExam);
    if (beds.length && exams.length) {
      const emergencyBeds = beds.filter((b) => /cap cuu|hoi suc|icu|chong doc/.test(nameKey(b.department ?? "")) || /^[HT]\.[12]\./i.test((b.bed_code ?? "").trim()));
      // Thời gian cấp cứu THỰC TẾ = hợp các khoảng order_at→result_at của dòng giường cấp cứu/hồi sức; null nếu thiếu giờ ở bất kỳ dòng nào. Khác tổng thời gian nằm viện.
      const emergencyMin = emergencyBeds.length ? unionMinutes(emergencyBeds) : null;
      for (const e of exams) {
        const emergencyScope = emergencyBeds.length > 0 && !!e.order_date && dayOf(admitAt) === e.order_date && beds.some((b) => b.order_date === e.order_date);
        let emergencyFlagged = false;
        if (emergencyScope) {
          // Điều 4c khoản 1(c): thời gian cấp cứu/điều trị ≤ 04 giờ → được thanh toán tiền khám. Tổng thời gian nằm ≤ 240 phút kéo theo thời gian cấp cứu ≤ 240 (cận trên hợp lệ);
          // tổng > 240 phút thì KHÔNG suy ra thời gian cấp cứu > 240 → cần giờ riêng của khoa cấp cứu.
          const exceptionProven = (stayMin !== null && stayMin <= 240) || (emergencyMin !== null && emergencyMin <= 240);
          if (stayMin === null && emergencyMin === null) R.noData("EXAM_EMERGENCY_ADMIT", "Thiếu giờ vào/ra viện và giờ nằm khoa cấp cứu để xét ngoại lệ ≤ 04 giờ (Điều 4c khoản 1 điểm c)");
          else {
            R.ok("EXAM_EMERGENCY_ADMIT");
            if (!exceptionProven) { emergencyFlagged = true; out.push(mk(e, "EXAM_EMERGENCY_ADMIT", "MEDIUM", `Công khám cùng ngày vào viện với giường cấp cứu/hồi sức${emergencyMin !== null ? ` (thời gian khoa cấp cứu ${Math.round(emergencyMin)} phút > 240)` : stayMin !== null ? ` (tổng thời gian nằm ${Math.round(stayMin)} phút > 240; chưa có giờ riêng của khoa cấp cứu)` : ""}. Chỉ không thanh toán khi người bệnh không đăng ký khám tại khoa khám bệnh (TT 39/2024 Điều 4b khoản 1); file XML không có trường luồng đăng ký khám và tên khoa không phải bằng chứng đăng ký nên CẦN ĐỐI CHIẾU, chưa kết luận vi phạm và không tính tiền.`, null)); }
          }
        }
        if (emergencyFlagged) emergencyExamLines.add(e);
      }
    }
    // EXAM_IN_INPATIENT_WARD (đặc tả 18/12/2026): chỉ dòng công khám (MA_NHOM 13) của hồ sơ MA_LOAI_KCB 03/04. Hợp lệ khi khám tại Khoa Khám bệnh
    // (MA_KHOA của XML3) TRƯỚC giờ vào nội trú (NGAY_VAO_NOI_TRU, trống thì NGAY_VAO); còn lại → CAO, tiền = THANH_TIEN_BH × MUC_HUONG/100.
    // Không cộng trùng EXAM_EMERGENCY_ADMIT: dòng đã gắn cờ cấp cứu, hoặc khám tại khoa cấp cứu/hồi sức trước giờ vào nội trú, xét ở quy tắc đó.
    const examLines = group.filter((l) => { const g = normGroup(l.group_code); return g ? g === "13" : isExam(l); });
    if (examLines.length) {
      const kinds = String(group.find((l) => l.visit_type)?.visit_type ?? "").split(";").map((x) => x.trim()).filter(Boolean).map((x) => x.padStart(2, "0"));
      if (!kinds.length) for (const e of examLines) { void e; R.noData("EXAM_IN_INPATIENT_WARD", "Ca thiếu MA_LOAI_KCB"); }
      else if (kinds.includes("03") || kinds.includes("04")) {
        const admitIn = toWallMs(group.map((l) => l.inpatient_admit_at).find((v) => v && v.length > 10) ?? group.map((l) => l.admit_at).find((v) => v && v.length > 10) ?? null);
        for (const e of examLines) {
          if (emergencyExamLines.has(e)) { R.skip("EXAM_IN_INPATIENT_WARD", "Cùng dòng đã gắn cờ EXAM_EMERGENCY_ADMIT (không cộng trùng)"); continue; }
          if (!ctx.examDepartments?.size) { R.noRef("EXAM_IN_INPATIENT_WARD", "Chưa cấu hình Khoa Khám bệnh (mã khoa KHOA_KHAM_BENH)"); continue; }
          const { dept, raw } = execDeptOf(e);
          if (!raw || !raw.trim()) { R.noData("EXAM_IN_INPATIENT_WARD", "Công khám thiếu MA_KHOA của XML3"); continue; }
          if (!dept) { R.noData("EXAM_IN_INPATIENT_WARD", "Mã khoa của công khám chưa có trong cấu hình mã khoa"); continue; }
          const t = toWallMs(e.order_at);
          if (t === null || admitIn === null) { R.noData("EXAM_IN_INPATIENT_WARD", "Thiếu giờ y lệnh khám (NGAY_YL) hoặc giờ vào nội trú"); continue; }
          const inKkb = ctx.examDepartments.has(dept);
          if (inKkb && t < admitIn) { R.ok("EXAM_IN_INPATIENT_WARD"); continue; }
          if (!inKkb && t < admitIn && /cap cuu|hoi suc|icu|chong doc/.test(nameKey(dept))) { R.skip("EXAM_IN_INPATIENT_WARD", "Khám tại khoa cấp cứu/hồi sức trước giờ vào nội trú: xét ở EXAM_EMERGENCY_ADMIT"); continue; }
          R.ok("EXAM_IN_INPATIENT_WARD");
          const amt = tier1Amount(e);
          out.push(mk(e, "EXAM_IN_INPATIENT_WARD", "HIGH", `Công khám tính tại khoa điều trị nội trú hoặc sau thời điểm nhập viện nội trú (khoa ${raw.trim()}, giờ y lệnh ${e.order_at!.replace("T", " ")}).${amt === null ? " File thiếu THANH_TIEN_BH hoặc MUC_HUONG nên chưa tính tiền nguy cơ." : " Tiền nguy cơ = THANH_TIEN_BH × MUC_HUONG/100."}`, amt));
        }
      } else for (const e of examLines) { void e; R.skip("EXAM_IN_INPATIENT_WARD", "Không phải hồ sơ nội trú (MA_LOAI_KCB khác 03/04)"); }
    }
    for (const e of exams) { void e; if (!first.visit_type) R.noData("EXAM_PICKUP_ONLY", "Ca thiếu loại KCB"); else R.ok("EXAM_PICKUP_ONLY"); }
    if (exams.length && first.visit_type && /^0?7$/.test(first.visit_type.trim())) for (const e of exams) out.push(mk(e, "EXAM_PICKUP_ONLY", "MEDIUM", `Loại KCB ${first.visit_type} (nhận thuốc theo hẹn, không khám bệnh) nhưng có công khám.`));
    if (legacy) { const kept = out.slice(startLen).filter((f) => !TT39_GATED.has(f.rule_code)); out.length = startLen; out.push(...kept); }
    R = RR;
  }

  // GIƯ22 sàng lọc lượt giường chưa giảm tỷ lệ. Không suy ra giường trống hoặc người phải giảm trừ.
  if (!(ctx.bedsByDept?.size || ctx.bedsAt)) { for (const l of lines) if (isBed(l) && !isFoldingBed(l)) R.noRef("BED_OVER_CAPACITY", "Chưa cấu hình số giường thực kê của khoa"); }
  if (ctx.bedsByDept?.size || ctx.bedsAt) {
    type Event = { time: number; delta: number; key: string };
    type Occupancy = { lines: Map<string, ReviewLine>; events: Event[]; unknown: Set<string> };
    const occ = new Map<string, Map<string, Occupancy>>();
    // Chỉ đếm dòng giường thường (không băng ca K), chưa bị giảm tỷ lệ (dòng đã thanh toán < 100% là đã ghép; dòng thiếu tỷ lệ vẫn đếm nhưng chỉ là cảnh báo đối chiếu, không tính tiền) và số lượng > 0.
    for (const l of lines.filter((x) => isBed(x) && dayOf(x.order_date) && bedDeptOf(x) && (ratio(x) ?? 1) >= 1 && !isFoldingBed(x) && (x.quantity === null || x.quantity === undefined || x.quantity > 0))) {
      const dept = normDeptKey(bedDeptOf(l)!);
      const days = Math.max(1, Math.ceil(l.quantity ?? 1));
      // Reject corrupt or unbounded quantities rather than expanding arbitrary dates.
      if (!Number.isSafeInteger(days) || days > 3660) { R.noData("BED_OVER_CAPACITY", "Số ngày giường không hợp lệ hoặc vượt phạm vi mở rộng an toàn"); continue; }
      const start = toWallMs(l.order_at), end = toWallMs(l.result_at);
      const key = l.case_ref.trim().toLowerCase();
      const m = occ.get(dept) ?? new Map<string, Occupancy>();
      occ.set(dept, m);
      for (let i = 0; i < days; i++) {
        const day = addDays(l.order_date!, i);
        const midnight = Date.parse(day + "T00:00:00Z");
        const timed = start !== null && end !== null && start < end && dayOf(l.order_at) === l.order_date;
        if (timed && end <= midnight) break;
        const e: Occupancy = m.get(day) ?? { lines: new Map(), events: [], unknown: new Set() };
        m.set(day, e);
        if (!e.lines.has(key)) e.lines.set(key, l);
        if (!timed) e.unknown.add(key);
        else e.events.push({ time: Math.max(midnight, start), delta: 1, key },
          { time: Math.min(midnight + 86400000, end), delta: -1, key });
      }
    }
    const flagged = new Map<string, { l: ReviewLine; dates: string[]; uncertain: boolean }>();
    for (const [dept, days] of occ) {
      for (const [day, e] of days) {
        if (ctx.ownDays && (day < ctx.ownDays.from || day > ctx.ownDays.to)) continue;
        const cap = ctx.bedsAt ? ctx.bedsAt(dept, day) : ctx.bedsByDept?.get(dept);
        if (!cap || !Number.isSafeInteger(cap) || cap <= 0) { R.noRef("BED_OVER_CAPACITY", "Khoa chưa có số giường thực kê hợp lệ tại ngày này"); continue; }
        // Kết thúc trước bắt đầu tại cùng mốc. Đếm mỗi MA_LK một lần dù nhiều dòng trùng giờ.
        const active = new Map<string, number>();
        let peak = 0, peakAt = -1;
        e.events.sort((a,b) => a.time - b.time || a.delta - b.delta);
        for (const { time, key, delta } of e.events) {
          const count = (active.get(key) ?? 0) + delta;
          if (count) active.set(key, count); else active.delete(key);
          if (active.size > peak) { peak = active.size; peakAt = time; }
        }
        const uncertain = peak <= cap && e.unknown.size > 0 && Math.min(e.lines.size, peak + e.unknown.size) > cap;
        if (uncertain) R.noData("BED_OVER_CAPACITY", "Thiếu giờ để xác định số lượt đồng thời");
        else R.ok("BED_OVER_CAPACITY");
        if (peak <= cap && !uncertain) continue;
        active.clear();
        for (const { time, key, delta } of e.events) {
          if (time > peakAt) break;
          const count = (active.get(key) ?? 0) + delta;
          if (count) active.set(key, count); else active.delete(key);
        }
        const keys = new Set(active.keys());
        if (uncertain) for (const key of e.unknown) keys.add(key);
        for (const key of [...keys].sort().slice(cap)) {
          const id = dept + "|" + key + "|" + uncertain;
          const f = flagged.get(id) ?? { l: e.lines.get(key)!, dates: [] as string[], uncertain };
          f.dates.push(day + " (" + (uncertain ? e.lines.size : peak) + " lượt/" + cap + " giường)");
          flagged.set(id, f);
        }
      }
    }
    for (const f of flagged.values()) out.push(mk(f.l, "BED_OVER_CAPACITY", f.uncertain ? "LOW" : "MEDIUM",
      `Khoa ${f.l.department}: ${f.uncertain ? "số lượt trong ngày cao hơn số giường thực kê, thiếu giờ để xác nhận vượt đồng thời" : "số lượt đồng thời cao nhất vượt số giường thực kê"}: ${f.dates.sort().slice(0, 3).join(", ")}${f.dates.length > 3 ? "…" : ""}. Chỉ xét dòng giường chưa ghi nhận giảm tỷ lệ. Đối chiếu sổ giường, không quy giảm trừ cho lượt được chọn.`, null));

  }

  // GIƯ... KHÁ11: bác sĩ khám quá 65 lượt/ngày.
  for (const l of lines) if (isExam(l)) { if (!l.ordering_staff || !l.order_date) R.noData("EXAM_OVER_CAPACITY", "Công khám thiếu mã bác sĩ hoặc ngày"); else if (isBeforeTT39(l.order_date)) R.noRef("EXAM_OVER_CAPACITY", "Khám trước 01/01/2025: áp dụng văn bản trước TT 39/2024 (Điều 2 khoản 4), chưa đọc nên không kết luận"); else R.ok("EXAM_OVER_CAPACITY"); }
  const perDoc = new Map<string, ReviewLine[]>();
  for (const l of lines.filter((x) => isExam(x) && x.ordering_staff && x.order_date && !isBeforeTT39(x.order_date))) { const k = `${l.ordering_staff}|${l.department ? normDeptKey(l.department) : ""}|${l.order_date}`; perDoc.set(k, [...(perDoc.get(k) ?? []), l]); }
  for (const g of perDoc.values()) {
    const seen = new Set<string>(); const uniq = g.filter((l) => { const k = l.case_ref.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    if (uniq.length <= MAX_EXAMS_PER_DOCTOR_DAY) continue;
    const ordered = [...uniq].sort((a,b) => Date.parse(a.order_at ?? "") - Date.parse(b.order_at ?? ""));
    const times = ordered.map(l => l.order_at && l.order_at.length > 10 ? Date.parse(l.order_at) : NaN);
    const chronological = times.every(Number.isFinite) && new Set(times).size === times.length;
    if (!chronological) {
      R.noData("EXAM_OVER_CAPACITY", "Thiếu giờ khám hoặc trùng giờ; không thể xác định thứ tự lượt vượt");
      const anchor = [...uniq].sort((a,b) => a.case_ref.localeCompare(b.case_ref))[0];
      out.push(mk(anchor, "EXAM_OVER_CAPACITY", "LOW", `Có ${uniq.length} ca khám trong ngày ${anchor.order_date} của bác sĩ ${anchor.ordering_staff}; cần đối chiếu bàn khám, thứ tự và thời gian vượt công suất. Chưa xác định ca giảm trừ. File không có mã bàn khám nên gom theo người khám + khoa + ngày (ước tính). Chỉ từ chối khi vượt 3 tháng liên tiếp và loại trừ thiên tai, dịch bệnh (TT 39/2024 Điều 4b).`, null));
      continue;
    }
    for (const l of ordered.slice(MAX_EXAMS_PER_DOCTOR_DAY)) out.push(mk(l, "EXAM_OVER_CAPACITY", "LOW", `Lượt theo giờ y lệnh thứ ${ordered.indexOf(l) + 1} của bác sĩ ${l.ordering_staff} ngày ${l.order_date}; cần đối chiếu công suất bàn khám và giai đoạn áp dụng trước khi giảm trừ. File không có mã bàn khám nên gom theo người khám + khoa + ngày (ước tính). Chỉ từ chối khi vượt 3 tháng liên tiếp và loại trừ thiên tai, dịch bệnh (TT 39/2024 Điều 4b).`, null));
  }

  // Liên ca theo mã người bệnh: khám ngay sau nội trú.
  const episodes = new Map<string, { ref: string; lines: ReviewLine[]; inpatient: boolean; start: string | null; end: string | null; icd: string }[]>();
  for (const [ref, g] of byCase) {
    const p = g.find((l) => l.patient_code)?.patient_code;
    if (!p) { if (g.some(isExam)) R.noData("EXAM_AFTER_INPATIENT", "Ca có công khám nhưng thiếu mã người bệnh để nối liên ca"); continue; }
    const dates = g.map((l) => l.order_date).filter(Boolean).sort() as string[];
    const start = dayOf(g.map((l) => l.admit_at ?? l.admit_date).find(Boolean)) ?? dates[0] ?? null;
    const end = dayOf(g.map((l) => l.discharge_at ?? l.discharge_date).find(Boolean)) ?? dates[dates.length - 1] ?? null;
    const arr = episodes.get(p) ?? []; arr.push({ ref, lines: g, inpatient: g.some(isBed), start, end, icd: (g.find((l) => l.icd)?.icd ?? "").toUpperCase() }); episodes.set(p, arr);
  }
  for (const eps of episodes.values()) {
    for (const o of eps.filter((e) => !e.inpatient && e.start)) {
      const exam = o.lines.find(isExam); if (!exam) continue;
      R.ok("EXAM_AFTER_INPATIENT");
      const prevIn = eps.find((i) => i.inpatient && i.end && i.end === o.start && i.icd.slice(0, 3) && i.icd.slice(0, 3) === o.icd.slice(0, 3));
      if (prevIn) out.push(mk(exam, "EXAM_AFTER_INPATIENT", "MEDIUM", `Đợt ngoại trú bắt đầu đúng ngày ra viện nội trú (${prevIn.ref}, ${prevIn.end}), cùng nhóm bệnh ${o.icd.slice(0, 3)}; cần xác minh đợt cấp thuốc ≤ 7 ngày và loại KCB thực tế trước khi kết luận.`, null));
    }
  }

  const uniq = new Map<string, FindingDraft>();
  for (const [index, f] of out.entries()) {
    // Phân bổ một lần theo ngày. Hai dòng cùng khoa thiếu line_id vẫn có phần tiền riêng.
    const key = f.rule_code === "BED_MULTI_DEPT_DAY_OVER" || f.rule_code === "BED_OVER_CAPACITY"
      ? `allocation:${index}`
      : `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}`;
    if (!uniq.has(key)) uniq.set(key, f);
  }
  return [...uniq.values()];
}
