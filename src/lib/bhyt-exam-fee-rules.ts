import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { nameKey, type FindingDraft, type ReviewLine } from "./bhyt-review-engine";

// Chuyên đề giám định BHYT về TIỀN KHÁM (CV 285/BHXH-CSYT, CV 4861/BHXH-CSYT, TT 52/2017/TT-BYT, QĐ 4210/QĐ-BYT).
// Hàm thuần, chỉ dùng cột đã có trong file xuất HIS (mã ca, tên dịch vụ, ngày y lệnh, số tiền). Là cảnh báo "cần xem lại", không tự kết luận sai.
// Các chuyên đề cần dữ liệu mà file hiện chưa có (loại đợt nội/ngoại trú, ngày vào/ra viện, định danh liên ca, lý do vào viện)
// chưa chạy được: sau nội trú ≤7 ngày, ĐTĐ/THA < 3 tuần, công khám của BN cấp cứu, tách lượt thay băng/YHCT/thận nhân tạo.
export const EXAM_FEE_RULE_LABEL = {
  EXAM_WITH_ENT_ENDOSCOPY: "Công khám TMH cùng ngày nội soi TMH",
  EXAM_REPEATED_SPECIALTY: "Công khám lặp trong đợt (RHM/YHCT/PHCN)",
  EXAM_SECOND_SPECIALTY_FULL_PRICE: "Khám chuyên khoa thứ hai trong cùng lần đến khám nhưng thanh toán trên 30% giá",
  EXAM_VISIT_RATIO_SCALE: "Công khám từ lần thứ 3 trong ca thanh toán cao hơn thang tỷ lệ 100/30/10/0",
} as const;

const SPECIALTIES: { key: string; test: (k: string) => boolean; label: string }[] = [
  { key: "RHM", label: "Răng hàm mặt", test: (k) => k.includes("rang ham mat") || /\brhm\b/.test(k) },
  { key: "YHCT", label: "Y học cổ truyền", test: (k) => k.includes("y hoc co truyen") || /\byhct\b/.test(k) },
  { key: "PHCN", label: "Phục hồi chức năng", test: (k) => k.includes("phuc hoi chuc nang") || /\bphcn\b/.test(k) },
];
const isExam = (l: ReviewLine) => !!l.item_name && /^kham\b/.test(nameKey(l.item_name));
const isEntExam = (l: ReviewLine) => { const k = nameKey(l.item_name ?? ""); return /^kham\b/.test(k) && (k.includes("tai mui hong") || /\btmh\b/.test(k)); };
const isEntEndoscopy = (l: ReviewLine) => { const k = nameKey(l.item_name ?? ""); return k.includes("noi soi") && (k.includes("tai mui hong") || /\btmh\b/.test(k) || /noi soi (tai|mui|hong|thanh quan)/.test(k)); };
const amountOf = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);
const mk = (l: ReviewLine, rule_code: keyof typeof EXAM_FEE_RULE_LABEL, description: string): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code, issue_type: "KHAC", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amountOf(l), description,
});

export function runExamFeeChecks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(EXAM_FEE_RULE_LABEL));
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
  for (const group of byCase.values()) {
    // CV 285 + CV 4861: khám TMH bằng máy nội soi thì chỉ thanh toán tiền khám, không thanh toán thêm nội soi TMH cùng ngày y lệnh.
    for (const e of group.filter(isEntExam)) {
      if (!e.order_date) R.noData("EXAM_WITH_ENT_ENDOSCOPY", "Công khám TMH thiếu ngày y lệnh"); else R.ok("EXAM_WITH_ENT_ENDOSCOPY");
      const scope = group.filter((x) => isEntEndoscopy(x) && (!!e.order_date && !!x.order_date && x.order_date === e.order_date));
      if (scope.length) out.push(mk(e, "EXAM_WITH_ENT_ENDOSCOPY", `Có công khám Tai mũi họng cùng ${e.order_date ? "ngày y lệnh" : "ca"} với ${scope.map((x) => x.item_code).join(", ")} (nội soi TMH). Nếu bác sĩ dùng máy nội soi để khám thì chỉ thanh toán tiền khám, không thanh toán nội soi (CV 285, CV 4861): cần xem lại hồ sơ.`));
    }
    // CV 285: trong một đợt điều trị ngoại trú RHM/YHCT/PHCN chỉ tính 01 lần công khám — các lần khám ngày sau lần đầu là nghi giảm trừ.
    for (const sp of SPECIALTIES) {
      for (const l of group) if (isExam(l) && sp.test(nameKey(l.item_name ?? ""))) { if (!l.order_date) R.noData("EXAM_REPEATED_SPECIALTY", "Công khám thiếu ngày y lệnh"); else R.ok("EXAM_REPEATED_SPECIALTY"); }
      const exams = group.filter((l) => isExam(l) && sp.test(nameKey(l.item_name ?? "")) && l.order_date).sort((a, b) => a.order_date!.localeCompare(b.order_date!));
      const first = exams[0]?.order_date;
      if (!first) continue;
      for (const l of exams) if (l.order_date! > first) out.push(mk(l, "EXAM_REPEATED_SPECIALTY", `Công khám ${sp.label} ngày ${l.order_date} sau lần khám đầu (${first}) trong cùng ca/đợt điều trị; chỉ tính 01 lần công khám cho cả đợt (CV 285). Cần xem lại có phải lượt khám mới hay không.`));
    }
  }
  // TT 39/2024/TT-BYT Điều 4b khoản 3: cùng một lần đến khám, khám thêm chuyên khoa khác thì từ lần thứ 02 chỉ tính 30% giá khám (tổng tối đa 02 lần giá khám).
  // Chỉ xét khi file có cột tỷ lệ thanh toán; mã khám khác nhau = chuyên khoa khác nhau; cùng mã lặp lại thuộc quy tắc khác.
  for (const group of byCase.values()) {
    for (const l of group) if (isExam(l)) { if (l.pay_ratio === null || l.pay_ratio === undefined) R.noData("EXAM_SECOND_SPECIALTY_FULL_PRICE", "File không có tỷ lệ thanh toán của dòng khám"); else R.ok("EXAM_SECOND_SPECIALTY_FULL_PRICE"); }
    const exams = group.filter((l) => isExam(l) && l.pay_ratio !== null && l.pay_ratio !== undefined).sort((a, b) => (a.order_date ?? "").localeCompare(b.order_date ?? ""));
    const firstCode = exams[0]?.item_code.toLowerCase();
    if (!firstCode) continue;
    for (const l of exams.slice(1)) {
      if (l.item_code.toLowerCase() === firstCode || (l.pay_ratio ?? 100) <= 30) continue;
      const a = amountOf(l);
      out.push({ ...mk(l, "EXAM_SECOND_SPECIALTY_FULL_PRICE", `Công khám "${l.item_name}" là lần khám thứ 02 trở đi trong ca (khác chuyên khoa với lần đầu ${exams[0].item_code}) nhưng thanh toán ${l.pay_ratio}%; TT 39/2024 Điều 4b khoản 3 chỉ tính 30% giá khám, tổng tối đa 02 lần giá. Nếu là lượt khám khác ngày/khác đợt thì đối chiếu hồ sơ.`), amount_at_risk: a !== null ? a * (1 - 0.3 / ((l.pay_ratio ?? 100) / 100)) : null });
    }
  }
  // QĐ 3556 (sửa đổi TYLE_TT_DV, nguồn 3176): tiền khám — lần 1: 100; lần 2–4: 30; lần 5: 10; từ lần 6: 0.
  // Lần 2 do EXAM_SECOND_SPECIALTY_FULL_PRICE xử lý; quy tắc này chỉ xét lần ≥3 (không trùng finding).
  // Thứ tự lần khám = thứ tự thời điểm y lệnh (order_at ?? order_date) rồi line_id; dòng không có thời điểm → không xếp được lần → noData.
  // Số lần là cận dưới (chỉ đếm dòng khám có trong file); tiền chênh null khi thiếu thành tiền hoặc tỷ lệ.
  for (const group of byCase.values()) {
    const exams = group.filter(isExam);
    if (exams.length < 3) { for (const l of exams) R.ok("EXAM_VISIT_RATIO_SCALE"); continue; }
    const timed = exams.filter((l) => (l.order_at ?? l.order_date));
    for (const l of exams) { if (!(l.order_at ?? l.order_date)) R.noData("EXAM_VISIT_RATIO_SCALE", "Công khám thiếu thời điểm y lệnh, không xếp được thứ tự lần khám"); else if (l.pay_ratio === null || l.pay_ratio === undefined) R.noData("EXAM_VISIT_RATIO_SCALE", "File không có tỷ lệ thanh toán của dòng khám"); else R.ok("EXAM_VISIT_RATIO_SCALE"); }
    if (timed.length < exams.length) continue; // thiếu thời điểm ở bất kỳ dòng nào → thứ tự không chắc chắn, không kết luận
    const ordered = [...timed].sort((a, b) => (a.order_at ?? a.order_date!).localeCompare(b.order_at ?? b.order_date!) || (a.line_id ?? "").localeCompare(b.line_id ?? "") || a.item_code.localeCompare(b.item_code));
    ordered.forEach((l, i) => {
      const n = i + 1;
      if (n < 3 || l.pay_ratio === null || l.pay_ratio === undefined) return;
      const allowed = n <= 4 ? 30 : n === 5 ? 10 : 0;
      if (l.pay_ratio <= allowed) return;
      const a = amountOf(l);
      out.push({ ...mk(l, "EXAM_VISIT_RATIO_SCALE", `Công khám "${l.item_name}" là lần khám thứ ${n} (theo thời điểm y lệnh) trong ca nhưng thanh toán ${l.pay_ratio}%; thang TYLE_TT_DV theo QĐ 3556 chỉ cho ${allowed}% (lần 1: 100; lần 2–4: 30; lần 5: 10; từ lần 6: 0). Số lần là cận dưới theo dòng có trong file; nếu là đợt khám khác thì đối chiếu hồ sơ.`), amount_at_risk: a !== null ? Math.round(a * (1 - allowed / l.pay_ratio)) : null });
    });
  }
  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}${f.rule_code === "EXAM_VISIT_RATIO_SCALE" ? `|${f.line_id ?? ""}` : ""}`; if (!uniq.has(k)) uniq.set(k, f); }
  return [...uniq.values()];
}
