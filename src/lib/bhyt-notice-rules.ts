import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { normHeader } from "./technique-sources";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Bộ quy tắc "chuyên đề giám định BHYT" cho nhóm lỗi thanh toán trùng/không đồng thời. Chỉ dùng cột đã có trong file xuất HIS
// (mã ca, mã/tên dịch vụ, ngày y lệnh, ICD). Hàm thuần, KHÔNG gắn với một bệnh viện: căn cứ là văn bản quy phạm dùng chung
// (VBHN 17/VBHN-BYT Điều 4 khoản 4 điểm a: không thanh toán DVKT thuộc quy trình của DVKT khác đã tính trong giá; CV 285/4861/4262 BHXH-CSYT;
// chuyên đề giám định DV.SQ.0001, DV.TK.0005, DV.KH.0003, DV.CN.0003; QĐ 2482/QĐ-BYT...).
// Là cảnh báo "cần đối chiếu hồ sơ" (có thể có chỉ định/thời điểm/kết quả riêng), không tự kết luận xuất toán.
export const NOTICE_RULE_LABEL = {
  ENDOSCOPY_DIAG_WITH_INTERVENTION: "Nội soi chẩn đoán tính thêm khi đã nội soi can thiệp",
  SINUS_SURGERY_WITH_NASAL_POLYP: "Cắt polyp mũi tính thêm trong PTNS mở xoang",
  ENT_ENDOSCOPY_WITH_EAR_WAX: "Nội soi TMH tính cùng lấy nút biểu bì ống tai",
  THYROID_US_WITH_NECK_US: "Siêu âm tuyến giáp cùng siêu âm hạch cổ/phần mềm cổ",
  HD_WITH_HDF_SAME_DAY: "Thận nhân tạo + HDF Online cùng ngày",
  HD_AND_HDF_SAME_MONTH: "Thận nhân tạo + HDF Online cùng tháng",
  DENGUE_NS1_AND_ANTIBODY: "Test nhanh Dengue NS1 và IgM/IgG cùng ca",
  UTEROTONIC_WITH_NORMAL_DELIVERY: "Thuốc co hồi tử cung kê riêng cùng đỡ đẻ thường",
  ICD_Z_PAID_BY_BHYT: "Mã ICD nhóm Z (khám sàng lọc/sức khỏe) thanh toán BHYT",
} as const;
/** Quy tắc có căn cứ là chuyên đề/quy trình/công văn chưa đối chiếu được bản gốc: chỉ cảnh báo, không xác định tiền. */
const NO_MONEY = new Set<string>(["ENDOSCOPY_DIAG_WITH_INTERVENTION", "SINUS_SURGERY_WITH_NASAL_POLYP", "ENT_ENDOSCOPY_WITH_EAR_WAX", "THYROID_US_WITH_NECK_US", "HD_WITH_HDF_SAME_DAY", "HD_AND_HDF_SAME_MONTH", "DENGUE_NS1_AND_ANTIBODY"]);
export type NoticeRuleCode = keyof typeof NOTICE_RULE_LABEL;

const k = (l: ReviewLine) => normHeader(`${l.item_name ?? ""}`); // giữ cả phần trong ngoặc (khác nameKey)
const code = (l: ReviewLine) => l.item_code.toLowerCase();
import { lineAmount as amountOf } from "./bhyt-excess";

const isIntervEndo = (l: ReviewLine) => /noi soi/.test(k(l)) && /(cat polyp|cam mau|lay di vat|can thiep)/.test(k(l)) && !/mui|xoang/.test(k(l));
/** Nội soi can thiệp cùng cơ quan với nội soi chẩn đoán đại/trực tràng: tên phải nêu rõ đại/trực/sigma; nội soi can thiệp dạ dày hoặc không nêu cơ quan thì không ghép. */
const isIntervColon = (l: ReviewLine) => isIntervEndo(l) && /(dai trang|truc trang|dai truc|sigma|\bdai\b|\btruc\b)/.test(k(l));
const isDiagColonEndo = (l: ReviewLine) => /noi soi (dai|truc|sigma)/.test(k(l)) && !/(cat polyp|cam mau|lay di vat|can thiep)/.test(k(l));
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
const isNs1 = (l: ReviewLine) => code(l).startsWith("24.0184") || /dengue.*(ns1|khang nguyen)/.test(k(l));
const isDengueAb = (l: ReviewLine) => code(l).startsWith("24.0187") || /dengue.*(igm|igg|khang the)/.test(k(l));
/** Ngày hiệu lực sửa khoản 3 Điều 23 Luật BHYT bởi Luật Phòng bệnh 114/2025/QH15 (khám định kỳ, khám sàng lọc không còn bị loại trừ). */
export const ICD_Z_SCREENING_COVERED_FROM = "2026-07-01";
const isUterotonic = (l: ReviewLine) => /(methylergometrin|oxytocin)/.test(k(l));
const isNormalDelivery = (l: ReviewLine) => code(l).startsWith("13.0033") || /do de thuong/.test(k(l));

const sameDay = (a: ReviewLine, b: ReviewLine) => !!a.order_date && !!b.order_date && a.order_date === b.order_date;
/** Ngày thực hiện (NGAY_TH_YL) khi cả hai dòng có; nếu một dòng thiếu thì dùng ngày y lệnh của cả hai. */
const byExec = (a: ReviewLine, b: ReviewLine) => !!a.exec_date && !!b.exec_date;
const sameExecDay = (a: ReviewLine, b: ReviewLine) => byExec(a, b) ? a.exec_date!.slice(0, 10) === b.exec_date!.slice(0, 10) : sameDay(a, b);
const month = (l: ReviewLine) => (l.order_date ?? "").slice(0, 7);

export function runNoticeChecks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const out: FindingDraft[] = [];
  const R = rec ?? new EvidenceRecorder();
  R.ran("ENDOSCOPY_DIAG_WITH_INTERVENTION", "SINUS_SURGERY_WITH_NASAL_POLYP", "ENT_ENDOSCOPY_WITH_EAR_WAX", "THYROID_US_WITH_NECK_US", "HD_WITH_HDF_SAME_DAY", "HD_AND_HDF_SAME_MONTH", "DENGUE_NS1_AND_ANTIBODY", "UTEROTONIC_WITH_NORMAL_DELIVERY", "ICD_Z_PAID_BY_BHYT");
  const dated = (c: string, l: ReviewLine) => { if (l.order_date) R.ok(c); else R.noData(c, "Thiếu ngày y lệnh để xét cùng ngày"); };
  const mk = (l: ReviewLine, rule_code: NoticeRuleCode, risk: "LOW" | "MEDIUM" | "HIGH", description: string): FindingDraft => ({
    line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
    order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: NO_MONEY.has(rule_code) ? null : amountOf(l), description,
  });
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const key = l.case_ref.toLowerCase(); byCase.set(key, [...(byCase.get(key) ?? []), l]); }
  for (const g of byCase.values()) {
    // Nội soi chẩn đoán đại/trực tràng khi đã cắt polyp (DV.SQ.0001, DV.TK.0005): cùng ngày = nghi trùng; khác ngày = xem lại chỉ định/kết quả riêng.
    for (const d of g.filter(isDiagColonEndo)) {
      dated("ENDOSCOPY_DIAG_WITH_INTERVENTION", d);
      // Chỉ ghép khi hai lần nội soi THỰC HIỆN cùng ngày (NGAY_TH_YL) và cùng cơ quan. Dòng không có ngày thực hiện mới dùng ngày y lệnh
      // (ghi rõ trong mô tả). Khác ngày/thiếu ngày hoặc khác cơ quan không kết luận.
      const iv = g.find((x) => isIntervColon(x) && sameExecDay(x, d));
      if (iv) out.push(mk(d, "ENDOSCOPY_DIAG_WITH_INTERVENTION", "MEDIUM",
        `Có nội soi can thiệp (${iv.item_code}) thực hiện cùng ngày, cùng cơ quan. Nội soi chẩn đoán chỉ tính riêng khi là lần độc lập có chỉ định, thời điểm và kết quả riêng (VBHN 17 Điều 4 khoản 4a; DV.SQ.0001, DV.TK.0005).${byExec(iv, d) ? "" : " (File thiếu ngày thực hiện NGAY_TH_YL nên xét theo ngày y lệnh.)"}`));
    }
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
    // Cùng tháng chỉ là tín hiệu cần rà log máy (HDF thay một buổi HD là hợp lệ): không ước tính tiền nguy cơ, để không làm phồng tổng.
    for (const f of hdfs) { if (month(f)) R.ok("HD_AND_HDF_SAME_MONTH"); else R.noData("HD_AND_HDF_SAME_MONTH", "Thiếu ngày y lệnh"); const m = hds.filter((x) => month(x) && month(x) === month(f)); if (m.length && !hds.some((x) => sameDay(x, f))) out.push({ ...mk(f, "HD_AND_HDF_SAME_MONTH", "LOW", `Trong tháng ${month(f)} ca có cả HD (${m.length} lượt) và HDF Online; cần rà log máy, y lệnh, giờ lọc để bảo đảm một buổi một công.`), amount_at_risk: null }); }
    // Test nhanh Dengue: NS1 (ngày bệnh 1–4) và IgM/IgG (từ ngày 5) — cùng ca có cả hai thì xem lại ngày bệnh (không có cột ngày bệnh trong file).
    const ns1 = g.find(isNs1), ab = g.find(isDengueAb);
    if (ns1 || ab) R.ok("DENGUE_NS1_AND_ANTIBODY");
    if (ns1 && ab) out.push(mk(ab, "DENGUE_NS1_AND_ANTIBODY", "LOW", `Ca có cả test NS1 (${ns1.item_code}) và IgM/IgG (${ab.item_code}); cần đối chiếu ngày bệnh ghi trong hồ sơ (NS1 ngày 1–4; IgM/IgG từ ngày 5).`));
    // Thuốc co hồi tử cung kê riêng cùng đỡ đẻ thường (DVKT 13.0033 đã gồm thuốc trong gói): chỉ kê thêm khi có biến chứng, ghi rõ trong hồ sơ.
    const nd = g.find(isNormalDelivery);
    if (nd) g.filter(isUterotonic).forEach(() => R.ok("UTEROTONIC_WITH_NORMAL_DELIVERY"));
    if (nd) for (const u of g.filter(isUterotonic)) out.push({ ...mk(u, "UTEROTONIC_WITH_NORMAL_DELIVERY", "MEDIUM", `Thuốc co hồi tử cung kê riêng cùng đỡ đẻ thường (${nd.item_code}); thuốc trong định mức gói chỉ được tính thêm khi có biến chứng (đờ tử cung, chảy máu sau sinh...) ghi rõ trong hồ sơ. Chỉ cảnh báo, không tính tiền: nguồn là thông báo giám định; nguyên tắc thuốc đã tính trong giá DVKT không thanh toán riêng có ở TT 20/2022/TT-BYT Điều 3 khoản 3 điểm b và NĐ 188/2025/NĐ-CP Điều 35 khoản 2 điểm i, nhưng chưa có văn bản xác định thuốc co hồi tử cung nằm trong giá đỡ đẻ thường.`), amount_at_risk: null });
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
  return [...uniq.values()];
}
