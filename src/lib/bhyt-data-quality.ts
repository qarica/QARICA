import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { minutesBetween } from "./technique-sources";
import { isParaclinicalGroup, maNhomKind } from "./bhyt-ma-nhom";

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
  XML_OUTPATIENT_TO_INPATIENT_RATE: "Ca khám ngoại trú có cận lâm sàng rồi nhập nội trú chưa ghi đủ loại KCB hoặc chưa tách mức hưởng",
} as const;
export type DataQualityRuleCode = keyof typeof DATA_QUALITY_LABEL;

/** Nhóm chi phí cận lâm sàng theo MA_NHOM (phụ lục 3 QĐ 5937): 1 xét nghiệm, 2 chẩn đoán hình ảnh, 3 thăm dò chức năng. */
/**
 * Loại KCB (MA_LOAI_KCB) — MỘT nơi duy nhất phân loại cho các quy tắc chất lượng dữ liệu/hành chính.
 * Căn cứ (đã đọc văn bản gốc): QĐ 1804/QĐ-BYT ngày 19/6/2026 Phụ lục 01 (hiệu lực từ ngày ký, thực hiện chậm nhất 01/8/2026) – 16 mã:
 *   01 khám bệnh · 02 điều trị ngoại trú · 03 điều trị nội trú · 04 điều trị ban ngày · 05 ngoại trú bệnh dài ngày (khám + lĩnh thuốc; có DVKT dùng 08)
 *   06 lưu tại PKĐK/PKĐKKV/nhà hộ sinh/TYT · 07 nhận thuốc theo hẹn · 08 bệnh dài ngày có khám + DVKT/thuốc · 09 nội trú dưới 04 giờ
 *   10 trường hợp khác · 11 lưu động · 12 tại nhà · 13 y học gia đình · 14 từ xa · 15 khám sức khỏe định kỳ · 16 khám sàng lọc.
 * QĐ 3556/QĐ-BYT: ghi theo PL01 QĐ 1804, tối đa 10 ký tự, nhiều loại hình ngăn bởi ";".
 * KHÔNG suy loại KCB từ mã khoa (QĐ 1804 PL02: cơ sở chọn mã khoa gần nhất với phạm vi chuyên môn của mình). Mã ngoài 01–16 → UNKNOWN; nhiều mã → MULTI
 * (quy tắc phụ thuộc loại KCB không kết luận).
 */
export type VisitKind = "EXAM" | "OUTPATIENT" | "INPATIENT" | "DAY_INPATIENT" | "CHRONIC_VISIT" | "TYT_STAY" | "MEDICATION_ONLY" | "CHRONIC_SERVICE" | "INPATIENT_UNDER_4H" | "OTHER_VISIT" | "MULTI" | "UNKNOWN" | "MISSING";
export const normVisitType = (v: string | null | undefined): string | null => { const t = String(v ?? "").trim(); return t ? t.replace(/^0+(?=\d)/, "").padStart(2, "0") : null; };
const VISIT_KIND_BY_CODE: Record<string, VisitKind> = { "01": "EXAM", "02": "OUTPATIENT", "03": "INPATIENT", "04": "DAY_INPATIENT", "05": "CHRONIC_VISIT", "06": "TYT_STAY", "07": "MEDICATION_ONLY", "08": "CHRONIC_SERVICE", "09": "INPATIENT_UNDER_4H", "10": "OTHER_VISIT", "11": "OTHER_VISIT", "12": "OTHER_VISIT", "13": "OTHER_VISIT", "14": "OTHER_VISIT", "15": "OTHER_VISIT", "16": "OTHER_VISIT" };
/** Tách MA_LOAI_KCB (có thể nhiều mã ngăn bởi ";" theo QĐ 3556) thành danh sách mã chuẩn hóa 2 chữ số. */
export function visitCodes(v: string | null | undefined): string[] {
  return String(v ?? "").split(/[;,|]/).map((x) => normVisitType(x)).filter((x): x is string => !!x);
}
export function visitKind(v: string | null | undefined): VisitKind {
  const codes = [...new Set(visitCodes(v))];
  if (!codes.length) return "MISSING";
  if (codes.length > 1) return "MULTI";
  return VISIT_KIND_BY_CODE[codes[0]] ?? "UNKNOWN";
}
/**
 * SO_NGAY_DTRI kỳ vọng theo chuẩn dữ liệu đang áp dụng (hai bản diễn giải chồng nhau trong bảng chuẩn QĐ 3556, đã đọc cả hai):
 *  - chuẩn "3176" (cổng giám định đang chạy; QĐ 130/4750/3176): 01, 07, 09 → 0; 02, 03, 04, 06 → ngày ra − ngày vào + 1; 05 → số ngày dùng thuốc; 08 → số ngày thực tế có DVKT.
 *  - chuẩn "3556" (diễn giải thay thế toàn bộ): mặc định ngày ra − ngày vào + 1 (03, 04, 06); 02/08 → số ngày có DVKT; 05/07 → số ngày dùng thuốc dài nhất; 09 → 0;
 *    01 và 10–16 văn bản không nêu riêng → không kết luận.
 * "SPAN" = so với ngày ra − ngày vào + 1; "ZERO" = phải bằng 0; "OTHER" = đếm theo thuốc/DVKT (không so với khoảng ngày); "NONE" = không kết luận.
 */
/**
 * Loại KCB dùng để tính SO_NGAY_DTRI: nhiều mã (vd "01;03", QĐ 3556 cho ghi nhiều loại hình) thì lấy mã cuối cùng là hình thức điều trị chính của đợt
 * (bộ quy tắc v2.1 mục 2.4: "01;03 thì tính theo nội trú 03").
 */
export function treatVisitKind(v: string | null | undefined): VisitKind {
  const k = visitKind(v);
  if (k !== "MULTI") return k;
  const codes = visitCodes(v);
  return VISIT_KIND_BY_CODE[codes[codes.length - 1]] ?? "UNKNOWN";
}
export type TreatDaysRule = "SPAN" | "ZERO" | "OTHER" | "NONE";
export function treatDaysRule(kind: VisitKind, standard: "3176" | "3556" = "3176"): TreatDaysRule {
  if (standard === "3556") {
    if (kind === "INPATIENT" || kind === "DAY_INPATIENT" || kind === "TYT_STAY") return "SPAN";
    if (kind === "INPATIENT_UNDER_4H") return "ZERO";
    if (kind === "OUTPATIENT" || kind === "CHRONIC_SERVICE" || kind === "CHRONIC_VISIT" || kind === "MEDICATION_ONLY") return "OTHER";
    return "NONE";
  }
  if (kind === "OUTPATIENT" || kind === "INPATIENT" || kind === "DAY_INPATIENT" || kind === "TYT_STAY") return "SPAN";
  if (kind === "EXAM" || kind === "MEDICATION_ONLY" || kind === "INPATIENT_UNDER_4H") return "ZERO";
  if (kind === "CHRONIC_VISIT" || kind === "CHRONIC_SERVICE") return "OTHER";
  return "NONE";
}
/** Loại KCB là ngoại trú (kê đơn ngoại trú): khám, điều trị ngoại trú, mạn tính 05/07/08. */
export const OUTPATIENT_PRESCRIBING_KINDS: ReadonlySet<VisitKind> = new Set<VisitKind>(["EXAM", "OUTPATIENT", "CHRONIC_VISIT", "MEDICATION_ONLY", "CHRONIC_SERVICE"]);
const GENDER_OK = new Set(["1", "2", "3", "nam", "nu", "nữ", "chua xac dinh", "chưa xác định"]);
const MIN_STAY_MINUTES = 240;

const dayOf = (v: string | null | undefined) => (v ? v.slice(0, 10) : null);
const hasHour = (v: string | null | undefined) => !!v && v.length > 10;

/** a trước b? Có giờ cả hai thì so đến phút, ngược lại chỉ so theo ngày (không kết luận khi cùng ngày mà thiếu giờ). */
const before = (a: string | null | undefined, b: string | null | undefined): boolean => {
  if (!a || !b) return false;
  if (hasHour(a) && hasHour(b)) return a < b;
  return dayOf(a)! < dayOf(b)!;
};

/** opts.partialCases: file chỉ gồm một phần dòng của mỗi ca (lô BHXH nêu sai sót). Quy tắc "y lệnh cuối của ca" đã xoá ở bộ v2.1; tham số giữ để tương thích. */
export function runDataQualityChecks(lines: ReviewLine[], opts: { standard?: "3176" | "3556"; partialCases?: string | null } = {}, rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(DATA_QUALITY_LABEL));
  const std = opts.standard === "3556" ? "3556" : "3176";
  const out: FindingDraft[] = [];
  const done = new Set<string>();
  const once = (rule: string, l: ReviewLine, perItem = false) => {
    const k = `${rule}|${l.case_ref.toLowerCase()}${perItem ? `|${l.item_code.toLowerCase()}|${l.order_at ?? l.order_date ?? ""}` : ""}`;
    if (done.has(k)) return false;
    done.add(k); return true;
  };
  const push = (rule: DataQualityRuleCode, l: ReviewLine, risk: FindingDraft["risk_level"], description: string, issue: FindingDraft["issue_type"] = "KHAC", amount: number | null = null) =>
    out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: rule, issue_type: issue, risk_level: risk, item_code: l.item_code, item_name: l.item_name, amount_at_risk: amount, description, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff });

  const fileHasResult = lines.some((l) => l.result_at);
  for (const l of lines) {
    const orderAt = l.order_at ?? l.order_date;
    const resultAt = l.result_at ?? l.result_date;
    const admitAt = l.admit_at ?? l.admit_date;
    const dischargeAt = l.discharge_at ?? l.discharge_date;

    if (!resultAt || !orderAt) R.noData("DQ_RESULT_BEFORE_ORDER", "Thiếu thời gian y lệnh hoặc kết quả"); else R.ok("DQ_RESULT_BEFORE_ORDER");
    if (resultAt) { if (!dischargeAt) R.noData("DQ_RESULT_AFTER_DISCHARGE", "Thiếu thời điểm ra viện"); else R.ok("DQ_RESULT_AFTER_DISCHARGE"); }
    if (!orderAt || (!admitAt && !dischargeAt)) R.noData("DQ_ORDER_OUTSIDE_STAY", "Thiếu y lệnh hoặc thời gian đợt"); else R.ok("DQ_ORDER_OUTSIDE_STAY");
    if (!admitAt || !dischargeAt) R.noData("DQ_ADMIT_AFTER_DISCHARGE", "Thiếu ngày vào hoặc ngày ra"); else R.ok("DQ_ADMIT_AFTER_DISCHARGE");
    if (l.group_code && isParaclinicalGroup(l.group_code)) { if (!fileHasResult) R.noData("DQ_CLS_NO_RESULT_DATE", "File không có cột ngày kết quả"); else R.ok("DQ_CLS_NO_RESULT_DATE"); }
    if (!l.gender) R.noData("DQ_INVALID_GENDER", "Thiếu giới tính"); else R.ok("DQ_INVALID_GENDER");
    if (treatDaysRule(treatVisitKind(l.visit_type), std) === "SPAN") { if (l.treat_days === null || l.treat_days === undefined || !admitAt || !dischargeAt) R.noData("DQ_ZERO_TREAT_DAYS", "Thiếu số ngày điều trị hoặc ngày vào/ra"); else R.ok("DQ_ZERO_TREAT_DAYS"); }
    if (before(resultAt, orderAt) && once("DQ_RESULT_BEFORE_ORDER", l, true))
      push("DQ_RESULT_BEFORE_ORDER", l, "MEDIUM", `Kết quả ${resultAt} có trước y lệnh ${orderAt}.`, "THIEU_HO_SO");
    if (before(dischargeAt, resultAt) && once("DQ_RESULT_AFTER_DISCHARGE", l, true))
      push("DQ_RESULT_AFTER_DISCHARGE", l, "LOW", `Kết quả ${resultAt} sau thời điểm ra viện ${dischargeAt}. Có thể hợp lệ khi kết quả trả muộn; đối chiếu giai đoạn gửi dữ liệu, phiên bản chuẩn và thời hạn bổ sung, không mặc định vi phạm thanh toán.`, "THIEU_HO_SO");
    if ((before(orderAt, admitAt) || before(dischargeAt, orderAt)) && once("DQ_ORDER_OUTSIDE_STAY", l, true))
      push("DQ_ORDER_OUTSIDE_STAY", l, "MEDIUM", `Y lệnh ${orderAt} nằm ngoài đợt ${admitAt ?? "?"} → ${dischargeAt ?? "?"}.`, "THIEU_HO_SO");
    if (before(dischargeAt, admitAt) && once("DQ_ADMIT_AFTER_DISCHARGE", l))
      push("DQ_ADMIT_AFTER_DISCHARGE", l, "HIGH", `Ngày vào ${admitAt} sau ngày ra ${dischargeAt}.`, "THIEU_HO_SO", null);
    if (fileHasResult && l.group_code && isParaclinicalGroup(l.group_code) && !resultAt && once("DQ_CLS_NO_RESULT_DATE", l, true))
      push("DQ_CLS_NO_RESULT_DATE", l, "MEDIUM", "NGAY_KQ để trống: có thể hợp lệ ở giai đoạn thông tuyến khi chưa có kết quả; đối chiếu hồ sơ đề nghị giám định và phiên bản chuẩn.", "THIEU_HO_SO");
    if (l.gender && !GENDER_OK.has(l.gender.trim().toLowerCase()) && once("DQ_INVALID_GENDER", l))
      push("DQ_INVALID_GENDER", l, "LOW", `Giới tính "${l.gender}" không thuộc mã 1 (nam), 2 (nữ), 3 (chưa xác định).`, "THIEU_HO_SO", null);
    if (l.treat_days === 0 && treatDaysRule(treatVisitKind(l.visit_type), std) === "SPAN") {
      const mins = minutesBetween(admitAt, dischargeAt);
      const days = dayOf(admitAt) && dayOf(dischargeAt) ? dayOf(admitAt) !== dayOf(dischargeAt) : false;
      if (((mins !== null && mins >= MIN_STAY_MINUTES) || days) && once("DQ_ZERO_TREAT_DAYS", l))
        push("DQ_ZERO_TREAT_DAYS", l, "MEDIUM", `SO_NGAY_DTRI = 0 nhưng thời gian ${admitAt} → ${dischargeAt}${mins !== null ? ` (${Math.floor(mins / 60)} giờ ${mins % 60} phút)` : ""}.`, "THIEU_HO_SO", null);
    }
  }

  // Loại KCB mà chuẩn quy định SO_NGAY_DTRI = 0 (01/07/09 theo chuẩn 3176; 09 theo chuẩn 3556) nhưng file ghi > 0.
  for (const l of lines) {
    if (treatDaysRule(treatVisitKind(l.visit_type), std) === "ZERO") { if (l.treat_days === null || l.treat_days === undefined) R.noData("DQ_TREAT_DAYS_MISMATCH", "Thiếu số ngày điều trị"); else R.ok("DQ_TREAT_DAYS_MISMATCH"); }
    if (l.treat_days !== null && l.treat_days !== undefined && l.treat_days > 0 && treatDaysRule(treatVisitKind(l.visit_type), std) === "ZERO" && once("DQ_TREAT_DAYS_MISMATCH", l))
      push("DQ_TREAT_DAYS_MISMATCH", l, "LOW", `Loại KCB ${l.visit_type} theo chuẩn dữ liệu ${std === "3556" ? "QĐ 3556" : "QĐ 3176/4750"} phải ghi SO_NGAY_DTRI = 0, file ghi ${l.treat_days}.`, "THIEU_HO_SO", null);
  }

  // Bộ quy tắc v2.1: loại KCB tính SO_NGAY_DTRI theo thuốc/DVKT ("OTHER"): 05 (và 07 theo chuẩn 3556) = số ngày dùng thuốc dài nhất;
  // 08 (và 02 theo chuẩn 3556) = số ngày thực tế có DVKT. Chỉ kết luận khi mọi dòng của hồ sơ có MA_NHOM nhận dạng được / mọi dòng thuốc có SO_NGAY.
  const OTHER_DVKT = new Set(["LAB", "IMAGING", "FUNCTIONAL", "PROCEDURE", "EXAM"]);
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) if (treatDaysRule(treatVisitKind(l.visit_type), std) === "OTHER") { const k = l.case_ref.toLowerCase(); const g = byCase.get(k); if (g) g.push(l); else byCase.set(k, [l]); }
  for (const g of byCase.values()) {
    const head = g.find((l) => l.treat_days !== null && l.treat_days !== undefined);
    if (!head) { R.noData("DQ_TREAT_DAYS_MISMATCH", "Thiếu số ngày điều trị"); continue; }
    const kind = treatVisitKind(head.visit_type);
    const byDrug = kind === "CHRONIC_VISIT" || kind === "MEDICATION_ONLY";
    let exp: number | null = null; let how = "";
    if (byDrug) {
      const drugs = g.filter((l) => maNhomKind(l.group_code) === "DRUG");
      if (drugs.length && drugs.every((l) => typeof l.drug_days === "number")) { exp = Math.max(...drugs.map((l) => l.drug_days as number)); how = "số ngày dùng thuốc dài nhất"; }
    } else if (g.every((l) => maNhomKind(l.group_code) !== "UNKNOWN")) {
      const days = new Set(g.filter((l) => OTHER_DVKT.has(maNhomKind(l.group_code))).map((l) => dayOf(l.exec_date ?? l.exec_at ?? l.order_at ?? l.order_date)).filter(Boolean));
      if (days.size) { exp = days.size; how = "số ngày thực tế có DVKT"; }
    }
    if (exp === null) { R.noData("DQ_TREAT_DAYS_MISMATCH", byDrug ? "Dòng thuốc thiếu số ngày dùng thuốc" : "Thiếu mã nhóm chi phí hoặc ngày thực hiện DVKT"); continue; }
    R.ok("DQ_TREAT_DAYS_MISMATCH");
    if (head.treat_days !== exp && once("DQ_TREAT_DAYS_MISMATCH", head))
      push("DQ_TREAT_DAYS_MISMATCH", head, "LOW", `Loại KCB ${head.visit_type}: SO_NGAY_DTRI = ${head.treat_days}, ${how} theo file = ${exp} (chuẩn dữ liệu ${std === "3556" ? "QĐ 3556" : "QĐ 3176/4750"}). Đối chiếu cách HIS tính số ngày điều trị.`, "THIEU_HO_SO", null);
  }

  // Bộ quy tắc v2.1 (QĐ 3556 Điều 2): khám ngoại trú có chỉ định CLS rồi nhập nội trú trong cùng đợt phải ghi đủ nhiều mã loại KCB (vd "01;03")
  // và xác định MUC_HUONG riêng cho phần ngoại trú và phần nội trú. File không có NGAY_VAO_NOI_TRU trên dòng chi phí nên lấy ngày của dòng giường sớm nhất làm mốc vào nội trú.
  const byCaseAll = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); const g = byCaseAll.get(k); if (g) g.push(l); else byCaseAll.set(k, [l]); }
  for (const g of byCaseAll.values()) {
    const beds = g.filter((l) => maNhomKind(l.group_code) === "BED");
    const bedDays = beds.map((l) => dayOf(l.period_from_at ?? l.exec_date ?? l.order_date)).filter((d): d is string => !!d).sort();
    if (!bedDays.length) continue;
    const start = bedDays[0];
    const lineDay = (l: ReviewLine) => dayOf(l.order_date);
    const pre = g.filter((l) => { const d = lineDay(l); return !!d && d < start && maNhomKind(l.group_code) !== "BED"; });
    const hasOutpatientVisit = pre.some((l) => maNhomKind(l.group_code) === "EXAM" || isParaclinicalGroup(l.group_code));
    if (!hasOutpatientVisit) continue;
    const head = g.find((l) => l.visit_type) ?? g[0];
    if (!head.visit_type) { R.noData("XML_OUTPATIENT_TO_INPATIENT_RATE", "Thiếu MA_LOAI_KCB"); continue; }
    R.ok("XML_OUTPATIENT_TO_INPATIENT_RATE");
    const codes = [...new Set(visitCodes(head.visit_type))];
    if (codes.length < 2) {
      if (once("XML_OUTPATIENT_TO_INPATIENT_RATE", head)) push("XML_OUTPATIENT_TO_INPATIENT_RATE", head, "LOW", `Có công khám/cận lâm sàng trước ngày vào nội trú ${start} (lấy theo dòng giường sớm nhất) nhưng MA_LOAI_KCB chỉ ghi "${head.visit_type}". QĐ 3556 yêu cầu ghi đủ các mã loại hình phát sinh, ví dụ 01;03. Đối chiếu hồ sơ.`, "THIEU_HO_SO", null);
      continue;
    }
    const post = g.filter((l) => { const d = lineDay(l); return !!d && d >= start; });
    const rates = [...pre, ...post].map((l) => l.benefit_rate);
    if (!pre.length || !post.length || rates.some((r) => r === null || r === undefined)) continue;
    const uniq = new Set(rates);
    // Chỉ cảnh báo khi cả đợt cùng một mức hưởng giảm (≤ 50%), dấu hiệu ca tự đến không đúng tuyến mà chưa tách mức hưởng ngoại trú/nội trú.
    if (uniq.size === 1 && (rates[0] as number) <= 50 && once("XML_OUTPATIENT_TO_INPATIENT_RATE", head))
      push("XML_OUTPATIENT_TO_INPATIENT_RATE", head, "LOW", `Ca ${head.visit_type} có phần ngoại trú trước ngày ${start} và phần nội trú, nhưng mọi dòng cùng MUC_HUONG ${rates[0]}%. Nếu là ca tự đến không đúng tuyến, phần ngoại trú và nội trú có tỷ lệ hưởng khác nhau (QĐ 3556 Điều 2). Đối chiếu hồ sơ; chỉ cảnh báo, không tính tiền.`, "THIEU_HO_SO", null);
  }

  // Nội trú (visit_type 03): SO_NGAY_DTRI so với ngày ra − ngày vào + 1.
  const dayNum = (d: string) => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000);
  for (const l of lines) {
    if (treatDaysRule(treatVisitKind(l.visit_type), std) !== "SPAN") continue;
    const a = dayOf(l.admit_at ?? l.admit_date), d = dayOf(l.discharge_at ?? l.discharge_date);
    if (!a || !d || l.treat_days === null || l.treat_days === undefined) R.noData("DQ_TREAT_DAYS_MISMATCH", "Thiếu ngày vào/ra hoặc số ngày điều trị"); else R.ok("DQ_TREAT_DAYS_MISMATCH");
    if (a && d && l.treat_days !== null && l.treat_days !== undefined && !before(l.discharge_at ?? l.discharge_date, l.admit_at ?? l.admit_date) && once("DQ_TREAT_DAYS_MISMATCH", l)) {
      const exp = dayNum(d) - dayNum(a) + 1;
      if (l.treat_days > exp) push("DQ_TREAT_DAYS_MISMATCH", l, "MEDIUM", `SO_NGAY_DTRI = ${l.treat_days} lớn hơn ngày ra − ngày vào + 1 = ${exp} (${a} → ${d}).`, "THIEU_HO_SO", null);
      else if (l.treat_days < exp && l.treat_days > 0) push("DQ_TREAT_DAYS_MISMATCH", l, "LOW", `SO_NGAY_DTRI = ${l.treat_days} nhỏ hơn ngày ra − ngày vào + 1 = ${exp} (${a} → ${d}). Đối chiếu trường hợp nghỉ/ra viện sớm trong ngày.`, "THIEU_HO_SO", null);
    }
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
  for (const l of lines) {
    if (l.treat_result?.trim() === "5" && (!l.patient_code || !(l.discharge_at ?? l.discharge_date))) R.noData("DQ_EXAM_AFTER_DEATH", "Kết quả tử vong nhưng thiếu mã người bệnh hoặc ngày ra viện");
    else if (l.patient_code) R.ok("DQ_EXAM_AFTER_DEATH");
    else R.noData("DQ_EXAM_AFTER_DEATH", "Thiếu mã người bệnh để nối các đợt");
    const d = l.patient_code ? deathDay.get(l.patient_code) : undefined;
    const day = dayOf(l.order_at ?? l.order_date);
    if (!d || !day || l.case_ref.toLowerCase() === d.case_ref.toLowerCase() || day <= d.day) continue;
    if (once("DQ_EXAM_AFTER_DEATH", l)) push("DQ_EXAM_AFTER_DEATH", l, "HIGH", `Có chi phí ngày ${day} sau khi người bệnh được ghi nhận tử vong (đợt ${d.case_ref}, ngày ra viện với kết quả điều trị "tử vong" ${d.day}; file không có cột ngày tử vong riêng nên cần đối chiếu hồ sơ).`, "THIEU_HO_SO", null);
  }
  return out;
}

/** Số dòng của quy tắc DQ_EXAM_AFTER_DEATH không đánh giá được (kết quả điều trị = tử vong nhưng thiếu mã người bệnh hoặc ngày ra viện). */
export function countDeathUnassessable(lines: ReviewLine[]): number {
  const cases = new Set<string>();
  for (const l of lines) if (l.treat_result?.trim() === "5" && (!l.patient_code || !(l.discharge_at ?? l.discharge_date))) cases.add(l.case_ref.toLowerCase());
  return cases.size;
}
