import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { minutesBetween } from "./technique-sources";
import { isParaclinicalGroup } from "./bhyt-ma-nhom";

// Kiểm tra chất lượng dữ liệu XML (QĐ 130/4750/3176/3556) trực tiếp từ các cột có trong file xuất HIS, KHÔNG cần danh mục mã dịch vụ.
// Hàm thuần, không gắn với một bệnh viện/năm. Quy tắc nào thiếu cột cần thiết thì tự bỏ qua (không báo lỗi giả).
// Căn cứ: Tiết 2.6 Khoản 2 Điều 21 QĐ 3618/QĐ-BHXH; QĐ 4210/QĐ-BYT, CV 7464/BYT-BH (SO_NGAY_DTRI); chỉ tiêu 22/40 Bảng 1 (tử vong).
// Là cảnh báo "cần đối chiếu", không tự kết luận xuất toán.
export const DATA_QUALITY_LABEL = {
  DQ_RESULT_BEFORE_ORDER: "Thời gian trả kết quả có trước y lệnh",
  DQ_RESULT_AFTER_DISCHARGE: "Thời gian trả kết quả có sau thời điểm ra viện",
  DQ_ORDER_OUTSIDE_STAY: "Y lệnh nằm ngoài thời gian đợt khám, chữa bệnh",
  DQ_ADMIT_AFTER_DISCHARGE: "Ngày vào sau ngày ra",
  DQ_CLS_NO_RESULT_DATE: "Cận lâm sàng không có ngày kết quả",
  DQ_INVALID_GENDER: "Giới tính mã hóa sai (chỉ 1, 2, 3)",
  DQ_ZERO_TREAT_DAYS: "Số ngày điều trị bằng 0 dù có thời gian nằm viện",
  DQ_EXAM_AFTER_DEATH: "Khám, chữa bệnh sau ngày tử vong",
  DQ_TREAT_DAYS_MISMATCH: "Số ngày điều trị nội trú lệch so với ngày ra − ngày vào + 1",
  DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE: "Y lệnh cuối cách ngày ra viện hơn 7 ngày",
} as const;
export type DataQualityRuleCode = keyof typeof DATA_QUALITY_LABEL;

/** Nhóm chi phí cận lâm sàng theo MA_NHOM (phụ lục 3 QĐ 5937): 1 xét nghiệm, 2 chẩn đoán hình ảnh, 3 thăm dò chức năng. */
/**
 * Loại KCB (MA_LOAI_KCB) — MỘT nơi duy nhất phân loại cho các quy tắc chất lượng dữ liệu/hành chính.
 * Chỉ phân loại các mã mà code hiện tại đã dựa vào (01 khám bệnh, 02 điều trị ngoại trú, 03 điều trị nội trú, 09 mã loại trừ khỏi
 * quy tắc SO_NGAY_DTRI = 0). Chưa đối chiếu bảng danh mục chuẩn đầy đủ nên mọi mã khác → UNKNOWN (quy tắc phụ thuộc loại KCB không kết luận).
 */
export type VisitKind = "EXAM" | "OUTPATIENT" | "INPATIENT" | "EXCLUDED_09" | "UNKNOWN" | "MISSING";
export const normVisitType = (v: string | null | undefined): string | null => { const t = String(v ?? "").trim(); return t ? t.replace(/^0+(?=\d)/, "").padStart(2, "0") : null; };
export function visitKind(v: string | null | undefined): VisitKind {
  const c = normVisitType(v);
  if (!c) return "MISSING";
  return c === "01" ? "EXAM" : c === "02" ? "OUTPATIENT" : c === "03" ? "INPATIENT" : c === "09" ? "EXCLUDED_09" : "UNKNOWN";
}
const GENDER_OK = new Set(["1", "2", "3", "nam", "nu", "nữ", "chua xac dinh", "chưa xác định"]);
const MIN_STAY_MINUTES = 240;

const amountOf = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : null);
const dayOf = (v: string | null | undefined) => (v ? v.slice(0, 10) : null);
const hasHour = (v: string | null | undefined) => !!v && v.length > 10;

/** a trước b? Có giờ cả hai thì so đến phút, ngược lại chỉ so theo ngày (không kết luận khi cùng ngày mà thiếu giờ). */
const before = (a: string | null | undefined, b: string | null | undefined): boolean => {
  if (!a || !b) return false;
  if (hasHour(a) && hasHour(b)) return a < b;
  return dayOf(a)! < dayOf(b)!;
};

export function runDataQualityChecks(lines: ReviewLine[]): FindingDraft[] {
  const out: FindingDraft[] = [];
  const done = new Set<string>();
  const once = (rule: string, l: ReviewLine, perItem = false) => {
    const k = `${rule}|${l.case_ref.toLowerCase()}${perItem ? `|${l.item_code.toLowerCase()}|${l.order_at ?? l.order_date ?? ""}` : ""}`;
    if (done.has(k)) return false;
    done.add(k); return true;
  };
  const push = (rule: DataQualityRuleCode, l: ReviewLine, risk: FindingDraft["risk_level"], description: string, issue: FindingDraft["issue_type"] = "KHAC", amount: number | null = amountOf(l)) =>
    out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: rule, issue_type: issue, risk_level: risk, item_code: l.item_code, item_name: l.item_name, amount_at_risk: amount, description, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff });

  const fileHasResult = lines.some((l) => l.result_at);
  for (const l of lines) {
    const orderAt = l.order_at ?? l.order_date;
    const resultAt = l.result_at ?? l.result_date;
    const admitAt = l.admit_at ?? l.admit_date;
    const dischargeAt = l.discharge_at ?? l.discharge_date;

    if (before(resultAt, orderAt) && once("DQ_RESULT_BEFORE_ORDER", l, true))
      push("DQ_RESULT_BEFORE_ORDER", l, "MEDIUM", `Kết quả ${resultAt} có trước y lệnh ${orderAt}.`, "THIEU_HO_SO");
    if (before(dischargeAt, resultAt) && once("DQ_RESULT_AFTER_DISCHARGE", l, true))
      push("DQ_RESULT_AFTER_DISCHARGE", l, "LOW", `Kết quả ${resultAt} sau thời điểm ra viện ${dischargeAt}. Nếu là kết quả đánh giá điều trị thì bổ sung và gửi hồ sơ thay thế (QĐ 3556).`, "THIEU_HO_SO");
    if ((before(orderAt, admitAt) || before(dischargeAt, orderAt)) && once("DQ_ORDER_OUTSIDE_STAY", l, true))
      push("DQ_ORDER_OUTSIDE_STAY", l, "MEDIUM", `Y lệnh ${orderAt} nằm ngoài đợt ${admitAt ?? "?"} → ${dischargeAt ?? "?"}.`, "THIEU_HO_SO");
    if (before(dischargeAt, admitAt) && once("DQ_ADMIT_AFTER_DISCHARGE", l))
      push("DQ_ADMIT_AFTER_DISCHARGE", l, "HIGH", `Ngày vào ${admitAt} sau ngày ra ${dischargeAt}.`, "THIEU_HO_SO", null);
    if (fileHasResult && l.group_code && isParaclinicalGroup(l.group_code) && !resultAt && once("DQ_CLS_NO_RESULT_DATE", l, true))
      push("DQ_CLS_NO_RESULT_DATE", l, "MEDIUM", "Dịch vụ cận lâm sàng không có ngày kết quả (NGAY_KQ để trống).", "THIEU_HO_SO");
    if (l.gender && !GENDER_OK.has(l.gender.trim().toLowerCase()) && once("DQ_INVALID_GENDER", l))
      push("DQ_INVALID_GENDER", l, "LOW", `Giới tính "${l.gender}" không thuộc mã 1 (nam), 2 (nữ), 3 (chưa xác định).`, "THIEU_HO_SO", null);
    if (l.treat_days === 0 && (visitKind(l.visit_type) === "MISSING" || visitKind(l.visit_type) === "EXAM" || visitKind(l.visit_type) === "OUTPATIENT" || visitKind(l.visit_type) === "INPATIENT")) {
      const mins = minutesBetween(admitAt, dischargeAt);
      const days = dayOf(admitAt) && dayOf(dischargeAt) ? dayOf(admitAt) !== dayOf(dischargeAt) : false;
      if (((mins !== null && mins >= MIN_STAY_MINUTES) || days) && once("DQ_ZERO_TREAT_DAYS", l))
        push("DQ_ZERO_TREAT_DAYS", l, "MEDIUM", `SO_NGAY_DTRI = 0 nhưng thời gian ${admitAt} → ${dischargeAt}${mins !== null ? ` (${Math.floor(mins / 60)} giờ ${mins % 60} phút)` : ""}.`, "THIEU_HO_SO", null);
    }
  }

  // Nội trú (visit_type 03): SO_NGAY_DTRI so với ngày ra − ngày vào + 1; y lệnh cuối cách ngày ra > 7 ngày (CV 8216/BHXH-CĐBHYT — cảnh báo đối chiếu).
  const dayNum = (d: string) => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000);
  const lastOrder = new Map<string, { day: string; line: ReviewLine }>();
  for (const l of lines) {
    if (visitKind(l.visit_type) !== "INPATIENT") continue;
    const a = dayOf(l.admit_at ?? l.admit_date), d = dayOf(l.discharge_at ?? l.discharge_date);
    if (a && d && l.treat_days !== null && l.treat_days !== undefined && !before(l.discharge_at ?? l.discharge_date, l.admit_at ?? l.admit_date) && once("DQ_TREAT_DAYS_MISMATCH", l)) {
      const exp = dayNum(d) - dayNum(a) + 1;
      if (l.treat_days > exp) push("DQ_TREAT_DAYS_MISMATCH", l, "MEDIUM", `SO_NGAY_DTRI = ${l.treat_days} lớn hơn ngày ra − ngày vào + 1 = ${exp} (${a} → ${d}).`, "THIEU_HO_SO", null);
      else if (l.treat_days < exp && l.treat_days > 0) push("DQ_TREAT_DAYS_MISMATCH", l, "LOW", `SO_NGAY_DTRI = ${l.treat_days} nhỏ hơn ngày ra − ngày vào + 1 = ${exp} (${a} → ${d}). Đối chiếu trường hợp nghỉ/ra viện sớm trong ngày.`, "THIEU_HO_SO", null);
    }
    const od = dayOf(l.order_at ?? l.order_date);
    const k = l.case_ref.toLowerCase();
    const cur = lastOrder.get(k);
    if (od && d && (!cur || od > cur.day)) lastOrder.set(k, { day: od, line: l });
  }
  for (const { day, line } of lastOrder.values()) {
    const d = dayOf(line.discharge_at ?? line.discharge_date);
    if (d && dayNum(d) - dayNum(day) > 7 && once("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE", line))
      push("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE", line, "LOW", `Y lệnh cuối ngày ${day}, ra viện ${d} (cách ${dayNum(d) - dayNum(day)} ngày). Đối chiếu bệnh án: có điều trị/theo dõi trong khoảng này không.`, "THIEU_HO_SO", null);
  }

  // Khám/điều trị sau ngày tử vong: cần mã người bệnh + kết quả điều trị (5 = tử vong) + NGÀY RA VIỆN của đợt đó.
  // File không có cột ngày tử vong riêng; ngày ra viện của đợt có kết quả "tử vong" là bằng chứng gián tiếp duy nhất → chỉ dùng khi có đủ cả hai.
  // Không dùng ngày y lệnh thay thế (thiếu ngày ra viện thì không kết luận).
  const deathDay = new Map<string, { day: string; case_ref: string }>();
  for (const l of lines) {
    if (!l.patient_code || l.treat_result?.trim() !== "5") continue;
    const day = dayOf(l.discharge_at ?? l.discharge_date);
    const cur = deathDay.get(l.patient_code);
    if (day && (!cur || day < cur.day)) deathDay.set(l.patient_code, { day, case_ref: l.case_ref });
  }
  const sumByCase = new Map<string, number>();
  for (const l of lines) sumByCase.set(l.case_ref.toLowerCase(), (sumByCase.get(l.case_ref.toLowerCase()) ?? 0) + (amountOf(l) ?? 0));
  for (const l of lines) {
    const d = l.patient_code ? deathDay.get(l.patient_code) : undefined;
    const day = dayOf(l.order_at ?? l.order_date);
    if (!d || !day || l.case_ref.toLowerCase() === d.case_ref.toLowerCase() || day <= d.day) continue;
    if (once("DQ_EXAM_AFTER_DEATH", l)) push("DQ_EXAM_AFTER_DEATH", l, "HIGH", `Có chi phí ngày ${day} sau khi người bệnh được ghi nhận tử vong (đợt ${d.case_ref}, ngày ra viện với kết quả điều trị "tử vong" ${d.day}; file không có cột ngày tử vong riêng nên cần đối chiếu hồ sơ).`, "THIEU_HO_SO", sumByCase.get(l.case_ref.toLowerCase()) || null);
  }
  return out;
}

/** Số dòng của quy tắc DQ_EXAM_AFTER_DEATH không đánh giá được (kết quả điều trị = tử vong nhưng thiếu mã người bệnh hoặc ngày ra viện). */
export function countDeathUnassessable(lines: ReviewLine[]): number {
  const cases = new Set<string>();
  for (const l of lines) if (l.treat_result?.trim() === "5" && (!l.patient_code || !(l.discharge_at ?? l.discharge_date))) cases.add(l.case_ref.toLowerCase());
  return cases.size;
}
