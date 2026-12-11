import { normHeader } from "./technique-sources";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Chuyên đề giám định BHYT Phụ lục 9 (dữ liệu, thủ tục hành chính) — phần kiểm tra được bằng dữ liệu dòng chi phí của HIS.
// Các chuyên đề cần dữ liệu ngoài file (danh mục thiết bị, nhân viên y tế đa nơi, thẻ BHYT, báo cáo xuất nhập tồn phim) chưa làm ở đây.
// Là cảnh báo "cần đối chiếu hồ sơ", không tự kết luận xuất toán.
export const ADMIN_RULE_CODES: Record<string, string> = {
  ADMIN_OUTPATIENT_EXAM_ONLY: "Điều trị ngoại trú chỉ phát sinh tiền khám bệnh",
  ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: "Một nhân viên y tế thực hiện dịch vụ kỹ thuật cùng một thời điểm cho từ hai người bệnh",
  ADMIN_EXAM_OVER_65_PER_DESK: "Công khám từ lần thứ 66 trở lên của một bàn khám trong một ngày",
  ADMIN_SARS_COV2_UNNAMED: "Xét nghiệm chẩn đoán SARS-CoV-2 dùng mã dịch vụ \"Virus\" chung, không có tên cụ thể",
};
export const ADMIN_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  ADMIN_OUTPATIENT_EXAM_ONLY: { title: ADMIN_RULE_CODES.ADMIN_OUTPATIENT_EXAM_ONLY, todo: "Hồ sơ điều trị ngoại trú nhưng chỉ có tiền khám: kiểm tra có đúng là điều trị ngoại trú (có thuốc/dịch vụ điều trị) hay chỉ là khám bệnh; sửa loại KCB trên HIS." },
  ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: { title: ADMIN_RULE_CODES.ADMIN_STAFF_SAME_TIME_MULTI_PATIENT, todo: "Đối chiếu thời gian thực hiện thật (bảng phân công, nhật ký máy). Cùng một người thực hiện cho 2 người bệnh trở lên cùng một thời điểm là bất thường; sửa thời gian hoặc người thực hiện." },
  ADMIN_EXAM_OVER_65_PER_DESK: { title: ADMIN_RULE_CODES.ADMIN_EXAM_OVER_65_PER_DESK, todo: "CV 285/BHXH-CSYT mục II.1a: một bàn khám (tính cả người bệnh BHYT và không BHYT, nhiều bác sĩ chung một bàn tính chung) quá 65 lượt/ngày thì từ lượt 66 thanh toán 50% giá khám; bàn chỉ khám 01 buổi/ngày ngưỡng là 33 lượt. Nếu sau tối đa 01 quý vẫn còn bàn khám vượt thì từ chối thanh toán từ lượt 66. File HIS thường chỉ có người bệnh BHYT nên số lượt thực tế có thể cao hơn số đếm được. Rà bàn khám và người khám." },
  ADMIN_SARS_COV2_UNNAMED: { title: ADMIN_RULE_CODES.ADMIN_SARS_COV2_UNNAMED, todo: "CV 1715/BHXH-CSYT (25/7/2025) mục 4: chỉ thanh toán xét nghiệm SARS-CoV-2 có tên cụ thể (RT-PCR xác định gen, kháng nguyên mẫu đơn, Ag test nhanh, Realtime RT-PCR). Không thanh toán khi dùng các mã \"Virus test nhanh / Virus Ag/Ab miễn dịch / Virus PCR / Virus Real-time PCR\" chung. Đối chiếu mã dịch vụ với danh mục TT 23/2024 chương 24." },
};
// Mã dịch vụ \"Virus\" chung (TT 23/2024 PL1 chương 24) — CV 1715/BHXH-CSYT mục 4 nêu không thanh toán khi dùng để chẩn đoán SARS-CoV-2.
export const SARS_UNNAMED_CODES = new Set(["24.0108.1720", "24.0109.1717", "24.0111.1717", "24.0110.1717", "24.0112.1717", "24.0114.1719", "24.0115.1719"]);

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
const amountOf = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);
const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string): FindingDraft => ({
  case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amountOf(l), description,
});
const EXAM = /^kham( |$)/;
const HANDS_ON = /^(kham|chup|sieu am|noi soi|phau thuat|thu thuat|dien tim|dien nao|nan |bo bot|xoa bop|cham cuu|dat |rach |khau )/;
export const MAX_EXAMS_PER_DESK_DAY = 65;

export function runAdminChecks(lines: ReviewLine[]): FindingDraft[] {
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }

  // Xét nghiệm SARS-CoV-2 dùng mã "Virus" chung (tên dòng nêu SARS-CoV-2/COVID thì mới cảnh báo, tránh bắt nhầm xét nghiệm virus khác).
  for (const l of lines) {
    const code = (l.item_code ?? "").trim().replace(/^'/, "");
    if (SARS_UNNAMED_CODES.has(code) && /(sars|cov ?2|covid|corona|ncov)/.test(norm(l))) out.push(mk(l, "ADMIN_SARS_COV2_UNNAMED", "HIGH", `Mã ${code} là mã "Virus" chung; xét nghiệm chẩn đoán SARS-CoV-2 phải dùng mã có tên cụ thể (CV 1715/BHXH-CSYT mục 4).`));
  }

  // Ngoại trú (loại KCB 02) mà mọi dòng đều là công khám.
  for (const g of byCase.values()) {
    const first = g.find((l) => l.visit_type);
    if (!first || !/^0?2$/.test(first.visit_type!.trim())) continue;
    const named = g.filter((l) => norm(l));
    if (named.length && named.every((l) => EXAM.test(norm(l)))) out.push(mk(named[0], "ADMIN_OUTPATIENT_EXAM_ONLY", "LOW", `Loại KCB ${first.visit_type} (điều trị ngoại trú) nhưng ca chỉ có ${named.length} dòng công khám, không có thuốc/dịch vụ điều trị.`));
  }

  // Một người thực hiện, cùng thời điểm (đến phút), từ hai người bệnh trở lên.
  const slots = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (!l.performing_staff || !l.order_at || l.order_at.length <= 10 || !HANDS_ON.test(norm(l))) continue;
    const k = `${l.performing_staff.trim().toLowerCase()}|${l.order_at}`;
    slots.set(k, [...(slots.get(k) ?? []), l]);
  }
  for (const ls of slots.values()) {
    const cases = new Set(ls.map((l) => l.case_ref.toLowerCase()));
    if (cases.size < 2) continue;
    const seen = new Set<string>();
    for (const l of ls) { const c = l.case_ref.toLowerCase(); if (seen.has(c)) continue; seen.add(c); if (seen.size > 1) out.push(mk(l, "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT", "MEDIUM", `${l.performing_staff} thực hiện "${l.item_name}" lúc ${(l.order_at ?? "").replace("T", " ")} trong khi cùng thời điểm đã có ${cases.size} người bệnh khác nhau (thời điểm y lệnh làm gần đúng thời điểm thực hiện).`)); }
  }

  // Công khám của một bàn khám (người khám + khoa) trong một ngày.
  const desks = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (!EXAM.test(norm(l)) || !l.order_date) continue;
    const who = (l.performing_staff ?? l.ordering_staff ?? "").trim().toLowerCase(); if (!who) continue;
    const k = `${who}|${(l.department ?? "").toLowerCase()}|${l.order_date}`;
    desks.set(k, [...(desks.get(k) ?? []), l]);
  }
  for (const ls of desks.values()) {
    const qty = ls.reduce((n, l) => n + (l.quantity ?? 1), 0);
    if (qty <= MAX_EXAMS_PER_DESK_DAY) continue;
    let run = 0;
    for (const l of ls) { run += l.quantity ?? 1; if (run > MAX_EXAMS_PER_DESK_DAY) out.push({ ...mk(l, "ADMIN_EXAM_OVER_65_PER_DESK", "MEDIUM", `Bàn khám của ${l.performing_staff ?? l.ordering_staff} ngày ${l.order_date} có ${qty} lượt khám, vượt ${MAX_EXAMS_PER_DESK_DAY}/ngày; dòng này là lượt thứ ${run} (CV 285: thanh toán 50% giá khám từ lượt 66).`), amount_at_risk: ((amountOf(l) ?? 0) / 2) || null }); }
  }

  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}`; if (!uniq.has(k)) uniq.set(k, f); }
  return [...uniq.values()];
}


/** Cùng một dòng công khám bị cả EXAM_OVER_CAPACITY (nội trú) và ADMIN_EXAM_OVER_65_PER_DESK báo: giữ một (ADMIN), tránh cộng đôi số tiền nghi vấn. */
export function dropDuplicateExamCapacity<T extends { rule_code: string; case_ref: string; item_code: string; order_date?: string | null }>(drafts: T[]): T[] {
  const key = (f: T) => `${f.case_ref.toLowerCase()}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}`;
  const admin = new Set(drafts.filter((f) => f.rule_code === "ADMIN_EXAM_OVER_65_PER_DESK").map(key));
  return drafts.filter((f) => !(f.rule_code === "EXAM_OVER_CAPACITY" && admin.has(key(f))));
}
