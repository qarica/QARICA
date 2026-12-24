import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { doneDay, sameDoneDay } from "./bhyt-same-day";
import { normHeader } from "./technique-sources";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Bộ quy tắc "chuyên đề giám định BHYT" cho nhóm lỗi thanh toán trùng/không đồng thời. Chỉ dùng cột đã có trong file xuất HIS
// (mã ca, mã/tên dịch vụ, ngày y lệnh, ICD). Hàm thuần, KHÔNG gắn với một bệnh viện: căn cứ là văn bản quy phạm dùng chung
// (VBHN 17/VBHN-BYT Điều 4 khoản 4 điểm a: không thanh toán DVKT thuộc quy trình của DVKT khác đã tính trong giá; CV 285/4861/4262 BHXH-CSYT;
// chuyên đề giám định DV.SQ.0001, DV.TK.0005, DV.KH.0003, DV.CN.0003; QĐ 2482/QĐ-BYT...).
// Là cảnh báo "cần đối chiếu hồ sơ" (có thể có chỉ định/thời điểm/kết quả riêng), không tự kết luận xuất toán.
export const NOTICE_RULE_LABEL = {
  SINUS_SURGERY_WITH_NASAL_POLYP: "Cắt polyp mũi tính thêm trong PTNS mở xoang",
  ENT_ENDOSCOPY_WITH_EAR_WAX: "Nội soi TMH tính cùng lấy nút biểu bì ống tai",
  THYROID_US_WITH_NECK_US: "Siêu âm tuyến giáp cùng siêu âm hạch cổ/phần mềm cổ",
  HD_WITH_HDF_SAME_DAY: "Thận nhân tạo + HDF Online cùng ngày",
  HD_HDF_MONTH_OVER_12: "Có HDF Online mà tổng buổi lọc máu trong tháng vượt 12",
  HD_WITH_HDF_SAME_CASE: "Thận nhân tạo thường quy và HDF Online trong cùng hồ sơ",
  HD_DAILY_OVER_CAPACITY: "Số ca thận nhân tạo trong ngày vượt công suất máy",
  ICD_Z_PAID_BY_BHYT: "Mã ICD nhóm Z (khám sàng lọc/sức khỏe) thanh toán BHYT",
} as const;
/** Quy tắc có căn cứ là chuyên đề/quy trình/công văn chưa đối chiếu được bản gốc: chỉ cảnh báo, không xác định tiền. */
const NO_MONEY = new Set<string>(["SINUS_SURGERY_WITH_NASAL_POLYP", "ENT_ENDOSCOPY_WITH_EAR_WAX", "THYROID_US_WITH_NECK_US", "HD_WITH_HDF_SAME_DAY", "HD_HDF_MONTH_OVER_12", "HD_WITH_HDF_SAME_CASE", "HD_DAILY_OVER_CAPACITY"]);
export type NoticeRuleCode = keyof typeof NOTICE_RULE_LABEL;

const k = (l: ReviewLine) => normHeader(`${l.item_name ?? ""}`); // giữ cả phần trong ngoặc (khác nameKey)
import { lineAmount as amountOf } from "./bhyt-excess";

const sameDay = sameDoneDay;
const isSinus = (l: ReviewLine) => /noi soi mo xoang/.test(k(l));
const isNasalPolyp = (l: ReviewLine) => /cat polyp mui/.test(k(l));
const isEarWax = (l: ReviewLine) => /lay nut bieu bi/.test(k(l));
const isEntEndo = (l: ReviewLine) => /noi soi (tai|mui|hong|thanh quan)/.test(k(l)) && !isEarWax(l) && !/phau thuat|mo xoang|cat polyp/.test(k(l));
const isThyroidUs = (l: ReviewLine) => /sieu am tuyen giap/.test(k(l));
// "cổ" và "cơ" cùng thành "co" khi bỏ dấu ("Siêu âm phần mềm (da, tổ chức dưới da, cơ)" bị tính nhầm là vùng cổ): kiểm trên chữ có dấu khi tên có dấu.
const isNeckUs = (l: ReviewLine) => {
  if (!/sieu am (hach|phan mem)/.test(k(l))) return false;
  const raw = (l.item_name ?? "").toLowerCase().normalize("NFC");
  return /[^\u0000-\u007f]/.test(raw) ? /(^|[^\p{L}])(cổ|hạch)($|[^\p{L}])/u.test(raw) : /\b(co|hach)\b/.test(raw);
};
const isHdf = (l: ReviewLine) => /(hemodiafiltration|\bhdf\b|tham tach sieu loc)/.test(k(l));
const isHd = (l: ReviewLine) => /than nhan tao/.test(k(l)) && !isHdf(l);
/** Thận nhân tạo cấp cứu: không đếm vào công suất máy chạy thận chu kỳ (xem hdCapacityChecks). */
const isEmergencyHd = (l: ReviewLine) => isHd(l) && /cap cuu/.test(k(l));
/** Ngày hiệu lực sửa khoản 3 Điều 23 Luật BHYT bởi Luật Phòng bệnh 114/2025/QH15 (khám định kỳ, khám sàng lọc không còn bị loại trừ). */
export const ICD_Z_SCREENING_COVERED_FROM = "2026-07-01";

export function runNoticeChecks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const out: FindingDraft[] = [];
  const R = rec ?? new EvidenceRecorder();
  R.ran("SINUS_SURGERY_WITH_NASAL_POLYP", "ENT_ENDOSCOPY_WITH_EAR_WAX", "THYROID_US_WITH_NECK_US", "HD_WITH_HDF_SAME_DAY", "HD_HDF_MONTH_OVER_12", "HD_WITH_HDF_SAME_CASE", "HD_DAILY_OVER_CAPACITY", "ICD_Z_PAID_BY_BHYT");
  const dated = (c: string, l: ReviewLine) => { if (l.order_date) R.ok(c); else R.noData(c, "Thiếu ngày y lệnh để xét cùng ngày"); };
  const mk = (l: ReviewLine, rule_code: NoticeRuleCode, risk: "LOW" | "MEDIUM" | "HIGH", description: string): FindingDraft => ({
    line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
    order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: NO_MONEY.has(rule_code) ? null : amountOf(l), description,
  });
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const key = l.case_ref.toLowerCase(); byCase.set(key, [...(byCase.get(key) ?? []), l]); }
  for (const g of byCase.values()) {
    // PTNS mở xoang hàm đã gồm lấy bệnh tích/polyp trong xoang: không tính thêm cắt polyp mũi (QĐ 915/QĐ-BYT; VBHN 17 Điều 4 khoản 4a).
    for (const p of g.filter(isNasalPolyp)) {
      dated("SINUS_SURGERY_WITH_NASAL_POLYP", p);
      // Chỉ ghép khi cùng ngày y lệnh; khác ngày/thiếu ngày không kết luận (có thể là lần phẫu thuật khác).
      const s = g.find((x) => isSinus(x) && sameDay(x, p));
      if (s) out.push(mk(p, "SINUS_SURGERY_WITH_NASAL_POLYP", "MEDIUM",
        `Có PTNS mở xoang (${s.item_code}) cùng ngày; polyp lấy trong xoang là một phần quy trình mở xoang. Chỉ tính thêm khi polyp mũi là tổn thương độc lập, có ghi nhận riêng (VBHN 17 Điều 4 khoản 4a, Điều 4d khoản 2).`));
    }
    // Lấy nút biểu bì ống tai ngoài + nội soi TMH cùng lượt (CV 4861 mục 7a; CV 4262 mục 2.5; DV.KH.0003/DV.CN.0003).
    for (const e of g.filter(isEntEndo)) {
      dated("ENT_ENDOSCOPY_WITH_EAR_WAX", e);
      // Chỉ ghép khi cùng ngày y lệnh (cùng lượt); khác ngày/thiếu ngày không kết luận.
      const w = g.find((x) => isEarWax(x) && sameDay(x, e));
      if (w) out.push(mk(e, "ENT_ENDOSCOPY_WITH_EAR_WAX", "MEDIUM",
        `Có lấy nút biểu bì ống tai ngoài (${w.item_code}) cùng ngày; nội soi chỉ là phương tiện quan sát thủ thuật, chỉ tính 01 công DVKT lấy nút biểu bì (CV 4861 mục 7a, CV 4262 mục 2.5).`));
    }
    // Siêu âm tuyến giáp + siêu âm hạch cổ/phần mềm cổ cùng ngày y lệnh.
    for (const n of g.filter(isNeckUs)) {
      dated("THYROID_US_WITH_NECK_US", n);
      const t = g.find((x) => isThyroidUs(x) && sameDay(x, n));
      if (t) out.push(mk(n, "THYROID_US_WITH_NECK_US", "MEDIUM", `Đã có siêu âm tuyến giáp (${t.item_code}) cùng ngày y lệnh; siêu âm hạch cổ/phần mềm vùng cổ chỉ chỉ định thêm khi có hội chẩn và lý do rõ trong hồ sơ.`));
    }
    // Thận nhân tạo: một buổi lọc một công; HDF Online thay thế một buổi HD, không tính thêm HD cùng buổi; trong tháng cần rà log máy/y lệnh.
    const hds = g.filter(isHd), hdfs = g.filter(isHdf);
    for (const h of hds) { dated("HD_WITH_HDF_SAME_DAY", h); const f = hdfs.find((x) => sameDay(x, h)); if (f) out.push(mk(h, "HD_WITH_HDF_SAME_DAY", "HIGH", `Cùng ngày đã có HDF Online (${f.item_code}); HDF thay thế một buổi HD, không tính thêm HD cùng buổi.`)); }
    // Mã ICD nhóm Z (khám sức khỏe/sàng lọc: Z00, Z02, Z11–Z13): một dòng cho mỗi ca.
    // Khoản 3 Điều 23 Luật BHYT (VBHN 40/VBHN-VPQH): quỹ không trả "khám sức khỏe"; từ 01/7/2026 sửa thành "Khám sức khỏe, trừ khám sức khỏe định kỳ và khám sàng lọc"
    // (điểm d khoản 1 Điều 44 Luật Phòng bệnh 114/2025/QH15). Từ ngày đó Z00 (khám định kỳ/tổng quát) và Z11–Z13 (sàng lọc) chỉ còn cảnh báo, không tính tiền; Z02 (khám vì lý do hành chính) vẫn tính.
    for (const x of g) { if ((x.icd ?? "").trim()) R.ok("ICD_Z_PAID_BY_BHYT"); else R.noData("ICD_Z_PAID_BY_BHYT", "Dòng không có ICD"); }
    const zCode = (x: ReviewLine) => (x.icd ?? "").split(/[;,]/).map((c) => c.trim()).find((c) => /^Z(00|02|1[1-3])/.test(c));
    const z = g.find((x) => !!zCode(x));
    if (z) {
      const code = zCode(z)!; const day = (z.order_date ?? z.admit_date ?? "").slice(0, 10);
      const screening = !/^Z02/.test(code);
      const after = !!day && day >= ICD_Z_SCREENING_COVERED_FROM;
      const law = "khoản 3 Điều 23 Luật BHYT (hợp nhất 40/VBHN-VPQH)";
      const f = mk(z, "ICD_Z_PAID_BY_BHYT", "MEDIUM", screening && after
        ? `Ca có mã ${code} (khám sức khỏe định kỳ/sàng lọc). Từ 01/7/2026 ${law}, sửa bởi điểm d khoản 1 Điều 44 Luật Phòng bệnh 114/2025/QH15, không loại trừ khám sức khỏe định kỳ và khám sàng lọc khỏi phạm vi quỹ; chỉ cảnh báo, không tính tiền. Kiểm tra mục đích khám: nếu là khám sức khỏe khác (xin việc, lái xe...) thì không thanh toán.`
        : screening && !day
          ? `Ca có mã ${code} (khám sức khỏe/sàng lọc) nhưng thiếu ngày; từ 01/7/2026 khám định kỳ và khám sàng lọc không còn bị loại trừ (${law}). Không tính tiền khi chưa xác định ngày.`
          : `Ca có mã ${code} thuộc khám sức khỏe${screening ? "/sàng lọc (trước 01/7/2026)" : " vì lý do hành chính"}; quỹ BHYT không thanh toán khám sức khỏe theo ${law}. Xem lại mục đích khám và mã bệnh.`);
      out.push(screening && (after || !day) ? { ...f, amount_at_risk: null } : f);
    }
  }
  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const key = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}`; if (!uniq.has(key)) uniq.set(key, f); }
  return [...uniq.values(), ...hdfMonthChecks(lines, R, mk), ...hdCapacityChecks(lines, R, mk)];
}

/** Số buổi chuẩn của lọc máu chu kỳ trong một tháng (3 buổi/tuần: thứ 2-4-6 hoặc 3-5-7), theo quy ước của bệnh viện. */
export const HD_SESSIONS_PER_MONTH = 12;
/** Hồ sơ lọc máu chu kỳ ngoại trú thường là một đợt khoảng 1 tháng. Hồ sơ dài hơn số ngày này (nội trú dài ngày…) thì đếm theo từng tháng dương lịch trong hồ sơ. */
export const HD_CASE_MAX_DAYS = 35;
// File có cả cột SO_LUONG (mỗi dòng 1 buổi) và cột tổng "sum(SO_LUONG)" (số buổi cả hồ sơ): đếm theo cột tổng.
const sessionsOf = (l: ReviewLine) => { const q = l.quantity_total ?? l.quantity; return typeof q === "number" && Number.isFinite(q) && q >= 1 && q <= 31 ? Math.round(q) : 1; };
const dayNo = (d: string) => Math.round(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const vnDate = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/**
 * Lọc máu chu kỳ: một tháng chuẩn 12 buổi. Tháng có HDF Online thì HDF thay một buổi thận nhân tạo thường quy (còn 11 HD + 1 HDF);
 * 12 HD + 1 HDF (tổng vượt 12) là tính thêm một buổi. Đếm theo HỒ SƠ (MA_LK): file thường gộp số buổi của cả đợt vào một dòng
 * với một ngày y lệnh, nên đếm theo tháng dương lịch dễ tách HDF và buổi chạy thường của cùng một đợt sang hai tháng.
 * Hồ sơ dài hơn HD_CASE_MAX_DAYS ngày (theo NGAY_VAO–NGAY_RA, thiếu thì theo ngày của các dòng) thì đếm theo từng tháng của
 * ngày thực hiện (NGAY_TH_YL, thiếu thì NGAY_YL). Số buổi = SO_LUONG của dòng (trống/không hợp lệ thì 1).
 * Chỉ cảnh báo, không tính tiền (tiền xuất toán theo file chốt BHXH).
 */
function hdfMonthChecks(lines: ReviewLine[], R: EvidenceRecorder, mk: (l: ReviewLine, rule_code: NoticeRuleCode, risk: "LOW" | "MEDIUM" | "HIGH", description: string) => FindingDraft): FindingDraft[] {
  const code = "HD_HDF_MONTH_OVER_12";
  R.ran("HD_WITH_HDF_SAME_CASE");
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (!isHdf(l) && !isHd(l)) continue;
    const k = l.case_ref.toLowerCase();
    byCase.set(k, [...(byCase.get(k) ?? []), l]);
  }
  const out: FindingDraft[] = [];
  for (const cl of byCase.values()) {
    const days = cl.map(doneDay).filter((d): d is string => !!d).sort();
    const admit = cl.find((l) => l.admit_date)?.admit_date ?? null, discharge = cl.find((l) => l.discharge_date)?.discharge_date ?? null;
    const from = admit ?? days[0] ?? null, to = discharge ?? days.at(-1) ?? null;
    const long = !!from && !!to && dayNo(to) - dayNo(from) + 1 > HD_CASE_MAX_DAYS;
    const groups = new Map<string, ReviewLine[]>();
    for (const l of cl) {
      let key = "";
      if (long) {
        const day = doneDay(l);
        if (!day) { R.noData(code, "Hồ sơ lọc máu dài hơn 1 tháng nhưng dòng thiếu ngày thực hiện/ngày y lệnh để gom theo tháng"); continue; }
        key = day.slice(0, 7);
      }
      R.ok(code); R.ok("HD_WITH_HDF_SAME_CASE");
      groups.set(key, [...(groups.get(key) ?? []), l]);
    }
    for (const [month, g] of groups) {
      const hds = g.filter((l) => !isHdf(l)), hdfs = g.filter(isHdf);
      if (!hdfs.length || !hds.length) continue;
      const hd = hds.reduce((n, l) => n + sessionsOf(l), 0), hdf = hdfs.reduce((n, l) => n + sessionsOf(l), 0);
      const total = hd + hdf;
      if (total <= HD_SESSIONS_PER_MONTH) {
        // HDF cùng ngày với buổi chạy thường đã có quy tắc HD_WITH_HDF_SAME_DAY, không báo lặp.
        // Chưa vượt 12 buổi nhưng vẫn có cả HDF và chạy thường trong cùng hồ sơ: BHXH có xuất toán dạng này (file giám định người dùng gửi 24/12/2026), nên cảnh báo mức thấp để đối chiếu chỉ định HDF.
        const scope = month ? `Tháng ${month.slice(5)}/${month.slice(0, 4)} của hồ sơ` : from && to ? `Hồ sơ đợt ${vnDate(from)}–${vnDate(to)}` : "Hồ sơ";
        for (const h of hdfs.filter((x) => !hds.some((d) => sameDay(d, x)))) out.push({ ...mk(h, "HD_WITH_HDF_SAME_CASE", "LOW", `${scope} có ${hd} buổi thận nhân tạo thường quy và ${hdf} buổi HDF Online (tổng ${total}, chưa vượt ${HD_SESSIONS_PER_MONTH}). BHXH có thể xuất toán HDF khi cùng hồ sơ chạy thường: đối chiếu chỉ định HDF Online và lịch chạy trong hồ sơ.`), patient_code: h.patient_code ?? null, amount_at_risk: null });
        continue;
      }
      const scope = month ? `Tháng ${month.slice(5)}/${month.slice(0, 4)} của hồ sơ` : from && to ? `Hồ sơ đợt ${vnDate(from)}–${vnDate(to)}` : "Hồ sơ";
      // Gắn vào dòng thận nhân tạo thực hiện muộn nhất (buổi tính thêm).
      const last = [...hds].sort((a, b) => (doneDay(a) ?? "").localeCompare(doneDay(b) ?? "") || (a.line_id ?? "").localeCompare(b.line_id ?? "")).at(-1)!;
      out.push({ ...mk(last, code, "HIGH", `${scope}: ${hd} buổi thận nhân tạo thường quy + ${hdf} buổi HDF Online = ${total} buổi, vượt ${HD_SESSIONS_PER_MONTH} buổi/tháng. Tháng có HDF thì HDF thay một buổi chạy thường (11 + 1); đối chiếu lịch chạy, bỏ ${total - HD_SESSIONS_PER_MONTH} buổi thận nhân tạo tính thêm hoặc giải trình chỉ định riêng.`), patient_code: last.patient_code ?? null, amount_at_risk: null });
    }
  }
  return out;
}

/**
 * Công suất chạy thận của bệnh viện theo lời người dùng ngày 24/12/2026: 35 máy chạy thận, mỗi máy 3 ca/ngày.
 * Sửa số máy hoặc số ca ở đây nếu khoa thay đổi.
 */
export const HD_MACHINES = 35;
export const HD_SHIFTS_PER_DAY = 3;
export const HD_DAILY_CAPACITY = HD_MACHINES * HD_SHIFTS_PER_DAY;

/**
 * Đếm số ca thận nhân tạo thường quy theo NGÀY THỰC HIỆN (NGAY_TH_YL, thiếu thì NGAY_YL) trên cả lô, so với công suất máy.
 * Mỗi dòng là một ca; dòng có SO_LUONG > 1 là dòng gộp nhiều buổi nên không xếp được vào một ngày (bỏ qua, ghi thiếu dữ liệu).
 * Không cần mã máy (MA_MAY). Ngày vượt công suất: đánh dấu mọi dòng thận nhân tạo của ngày đó để đối chiếu; không tính tiền
 * (không biết ca nào là ca vượt). Chỉ có nghĩa khi lô chứa đủ các ca của ngày đó.
 * Không đếm thận nhân tạo cấp cứu: 35 máy × 3 ca là công suất chạy thận chu kỳ; ca cấp cứu phát sinh ngoài lịch, thường chạy ở khoa cấp cứu/hồi sức
 * (khi người dùng giao tự chọn ngày 24/12/2026, chọn cách ít bắt nhầm nhất). Cũng không đếm HDF Online (chỉ đếm như cũ: dòng thận nhân tạo thường quy).
 */
function hdCapacityChecks(lines: ReviewLine[], R: EvidenceRecorder, mk: (l: ReviewLine, rule_code: NoticeRuleCode, risk: "LOW" | "MEDIUM" | "HIGH", description: string) => FindingDraft): FindingDraft[] {
  const code = "HD_DAILY_OVER_CAPACITY";
  const byDay = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (!isHd(l) || isEmergencyHd(l)) continue;
    const q = l.quantity_total ?? l.quantity;
    if (typeof q === "number" && Number.isFinite(q) && q > 1) { R.noData(code, "Dòng thận nhân tạo gộp nhiều buổi (số lượng > 1) nên không xếp được theo ngày"); continue; }
    const day = doneDay(l);
    if (!day) { R.noData(code, "Thiếu ngày thực hiện/ngày y lệnh để đếm ca trong ngày"); continue; }
    R.ok(code);
    byDay.set(day, [...(byDay.get(day) ?? []), l]);
  }
  const out: FindingDraft[] = [];
  for (const [day, g] of byDay) {
    if (g.length <= HD_DAILY_CAPACITY) continue;
    for (const l of g) out.push({ ...mk(l, code, "MEDIUM", `Ngày ${vnDate(day)} có ${g.length} ca thận nhân tạo thường quy, vượt công suất ${HD_DAILY_CAPACITY} ca/ngày (${HD_MACHINES} máy × ${HD_SHIFTS_PER_DAY} ca), dư ${g.length - HD_DAILY_CAPACITY} ca. Đối chiếu lịch chạy máy, sổ theo dõi và ngày thực hiện trên HIS.`), patient_code: l.patient_code ?? null, amount_at_risk: null });
  }
  return out;
}
