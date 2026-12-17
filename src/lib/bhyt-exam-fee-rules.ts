import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { sameDoneDay } from "./bhyt-same-day";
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
import { lineAmount as amountOf } from "./bhyt-excess";
/** TT 39/2024 hiệu lực 01/01/2025 (Điều 2 khoản 1, 4): khám trước ngày đó áp dụng văn bản cũ (chưa đọc) → quy tắc dựa Điều 4b không kết luận. */
const TT39_EFFECTIVE = "2025-01-01";
const LEGACY_WHY = "Khám trước 01/01/2025: áp dụng văn bản trước TT 39/2024 (Điều 2 khoản 4), chưa đọc nên không kết luận";
const validDay = (d?: string | null): d is string => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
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
    const scopes = group.filter(isEntEndoscopy);
    for (const e of group.filter(isEntExam)) {
      if (!validDay(e.order_date)) { R.noData("EXAM_WITH_ENT_ENDOSCOPY", "Công khám TMH thiếu ngày y lệnh hợp lệ"); continue; }
      const scope = scopes.filter(x => sameDoneDay(x, e) && !(e.visit_id && x.visit_id && e.visit_id !== x.visit_id));
      // Có nội soi khớp ngày hợp lệ → đã kết luận (có phát hiện); chỉ khi KHÔNG khớp mà còn nội soi thiếu ngày hợp lệ thì mới là thiếu dữ liệu.
      if (!scope.length && scopes.some(x => !validDay(x.order_date))) R.noData("EXAM_WITH_ENT_ENDOSCOPY", "Nội soi TMH thiếu ngày y lệnh hợp lệ");
      else R.ok("EXAM_WITH_ENT_ENDOSCOPY");
      if (scope.length) out.push({ ...mk(e, "EXAM_WITH_ENT_ENDOSCOPY", `Có công khám Tai mũi họng cùng ngày y lệnh với ${scope.map(x => x.item_code).join(", ")} (nội soi TMH). Nếu dùng máy nội soi để khám thì khoản cần xem xét là tiền nội soi, không phải tiền khám. Nếu nội soi được chỉ định riêng để chẩn đoán thì có thể thanh toán cả hai. Cần đối chiếu hồ sơ (CV 285, CV 4861).`), amount_at_risk: null });
    }
    // CV 285: trong một đợt điều trị ngoại trú RHM/YHCT/PHCN chỉ tính 01 lần công khám — các lần khám ngày sau lần đầu là nghi giảm trừ.
    for (const sp of SPECIALTIES) {
      for (const l of group) if (isExam(l) && sp.test(nameKey(l.item_name ?? ""))) { if (!validDay(l.order_date)) R.noData("EXAM_REPEATED_SPECIALTY", "Công khám thiếu ngày y lệnh"); else R.ok("EXAM_REPEATED_SPECIALTY"); }
      const exams = group.filter((l) => isExam(l) && sp.test(nameKey(l.item_name ?? "")) && validDay(l.order_date)).sort((a, b) => a.order_date!.localeCompare(b.order_date!));
      const first = exams[0]?.order_date;
      if (!first) continue;
      for (const l of exams) if (l.order_date! > first) out.push({ ...mk(l, "EXAM_REPEATED_SPECIALTY", `Công khám ${sp.label} ngày ${l.order_date} sau lần khám đầu (${first}) trong cùng ca/đợt điều trị; chỉ tính 01 lần công khám cho cả đợt (CV 285). Cần xem lại có phải lượt khám mới hay không.`), amount_at_risk: null });
    }
  }
  // TT 39/2024/TT-BYT Điều 4b khoản 3: cùng một lần đến khám, khám thêm chuyên khoa khác thì từ lần thứ 02 chỉ tính 30% giá khám (tổng tối đa 02 lần giá khám).
  // Chỉ xét khi file có cột tỷ lệ thanh toán; mã khám khác nhau = chuyên khoa khác nhau; cùng mã lặp lại thuộc quy tắc khác.
  // Dòng đã bị EXAM_SECOND_SPECIALTY_FULL_PRICE báo (và có số tiền) → EXAM_VISIT_RATIO_SCALE không cộng trùng phần 70% đã tính.
  const bySecond = new Map<ReviewLine, boolean>();
  for (const group of byCase.values()) {
    const code = "EXAM_SECOND_SPECIALTY_FULL_PRICE";
    const byDay = new Map<string, ReviewLine[]>();
    for (const l of group.filter(isExam)) {
      if (!validDay(l.order_date)) { R.noData(code, "Thiếu ngày y lệnh hợp lệ"); continue; }
      if (l.order_date < TT39_EFFECTIVE) { R.noRef(code, LEGACY_WHY); continue; }
      const day = `${l.order_date}|${l.visit_id || "UNKNOWN"}`;
      byDay.set(day, [...(byDay.get(day) ?? []), l]);
    }
    for (const exams of byDay.values()) {
      // Never infer chronological order from row position in the uploaded file.
      const timed = exams.every(l => typeof l.order_at === "string" && l.order_at.length > 10 && Number.isFinite(Date.parse(l.order_at)));
      const sorted = timed ? [...exams].sort((a, b) => Date.parse(a.order_at!) - Date.parse(b.order_at!)) : exams;
      const uniqueFirst = timed && (sorted.length === 1 || Date.parse(sorted[0].order_at!) < Date.parse(sorted[1].order_at!));
      const first = uniqueFirst ? sorted[0] : exams.filter(l => l.pay_ratio === 100).length === 1 ? exams.find(l => l.pay_ratio === 100) : undefined;
      for (const l of exams) {
        const ratio = l.pay_ratio;
        if (typeof ratio !== "number" || !Number.isFinite(ratio) || ratio < 0 || ratio > 100) { R.noData(code, "Thiếu tỷ lệ thanh toán hợp lệ"); continue; }
        if (exams.length === 1) { R.ok(code); continue; }
        if (!first || !first.item_code || !l.item_code) { R.noData(code, "Chưa xác định được thứ tự khám trong ngày"); continue; }
        R.ok(code);
        if (l === first || l.item_code.toLowerCase() === first.item_code.toLowerCase() || ratio <= 30) continue;
        const a = l.amount;
        bySecond.set(l, !!(l.visit_id && l.visit_id === first.visit_id && uniqueFirst && l.amount_basis === "BH" && a !== null && Number.isFinite(a) && a >= 0));
        out.push({ ...mk(l, code, `Công khám "${l.item_name}" cùng ngày với mã khám ${first.item_code}, tỷ lệ ${ratio}%; đối chiếu lần đến khám theo TT 39/2024 Điều 4b khoản 3. Chưa xác định khoản vượt nếu không chứng minh cùng lượt khám.`), amount_at_risk: l.visit_id && l.visit_id === first.visit_id && uniqueFirst && l.amount_basis === "BH" && a !== null && Number.isFinite(a) && a >= 0 ? Math.round(a * (1 - 30 / ratio)) : null });
      }
    }
  }
  // QĐ 3556 (sửa đổi TYLE_TT_DV, nguồn 3176): tiền khám — lần 1: 100; lần 2–4: 30; lần 5: 10; từ lần 6: 0.
  // Lần 2 do EXAM_SECOND_SPECIALTY_FULL_PRICE xử lý; quy tắc này chỉ xét lần ≥3 (không trùng finding).
  // Thứ tự lần khám = thứ tự thời điểm y lệnh (order_at ?? order_date) rồi line_id; dòng không có thời điểm → không xếp được lần → noData.
  // Số lần là cận dưới (chỉ đếm dòng khám có trong file); tiền chênh null khi thiếu thành tiền hoặc tỷ lệ.
  const validRatio = (r: unknown): r is number => typeof r === "number" && Number.isFinite(r) && r > 0 && r <= 100;
  for (const group of byCase.values()) {
    const exams = group.filter(isExam);
    if (exams.some((l) => validDay(l.order_date) && l.order_date! < TT39_EFFECTIVE)) { R.noRef("EXAM_VISIT_RATIO_SCALE", LEGACY_WHY, exams.length); continue; }
    if (exams.length < 3) { for (const l of exams) R.ok("EXAM_VISIT_RATIO_SCALE"); continue; }
    const timed = exams.filter((l) => (l.order_at ?? l.order_date));
    for (const l of exams) { if (!(l.order_at ?? l.order_date)) R.noData("EXAM_VISIT_RATIO_SCALE", "Công khám thiếu thời điểm y lệnh, không xếp được thứ tự lần khám"); else if (!validRatio(l.pay_ratio)) R.noData("EXAM_VISIT_RATIO_SCALE", "File không có tỷ lệ thanh toán hợp lệ (0–100) của dòng khám"); else R.ok("EXAM_VISIT_RATIO_SCALE"); }
    if (timed.length < exams.length) continue; // thiếu thời điểm ở bất kỳ dòng nào → thứ tự không chắc chắn, không kết luận
    const ordered = [...timed].sort((a, b) => (a.order_at ?? a.order_date!).localeCompare(b.order_at ?? b.order_date!) || (a.line_id ?? "").localeCompare(b.line_id ?? "") || a.item_code.localeCompare(b.item_code));
    ordered.forEach((l, i) => {
      const n = i + 1;
      if (n < 3 || !validRatio(l.pay_ratio)) return;
      const allowed = n <= 4 ? 30 : n === 5 ? 10 : 0;
      if (l.pay_ratio <= allowed) return;
      const a = amountOf(l);
      // Đã báo ở EXAM_SECOND_SPECIALTY_FULL_PRICE (mức 30%): lần 3–4 không báo lại; lần ≥5 chỉ tính phần chênh thêm so với 30% (không cộng trùng).
      const sec = bySecond.get(l);
      if (sec !== undefined && allowed >= 30) return;
      const amt = sec ? (a !== null ? Math.round(a * (30 - allowed) / l.pay_ratio) : null) : sec === false ? null : a !== null ? Math.round(a * (1 - allowed / l.pay_ratio)) : null;
      out.push({ ...mk(l, "EXAM_VISIT_RATIO_SCALE", `Công khám "${l.item_name}" là lần khám thứ ${n} (theo thời điểm y lệnh) trong ca nhưng thanh toán ${l.pay_ratio}%; thang TYLE_TT_DV theo QĐ 3556 chỉ cho ${allowed}% (lần 1: 100; lần 2–4: 30; lần 5: 10; từ lần 6: 0). Số lần là cận dưới theo dòng có trong file; nếu là đợt khám khác thì đối chiếu hồ sơ.`), amount_at_risk: amt });
    });
  }
  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}${f.rule_code === "EXAM_VISIT_RATIO_SCALE" ? `|${f.line_id ?? ""}` : ""}`; if (!uniq.has(k)) uniq.set(k, f); }
  return [...uniq.values()];
}
