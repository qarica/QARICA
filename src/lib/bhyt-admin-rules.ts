import { qtyOf } from "./bhyt-excess";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { normHeader } from "./technique-sources";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { icdMatches } from "./bhyt-review-engine";
import { OUTPATIENT_PRESCRIBING_KINDS, visitKind } from "./bhyt-data-quality";

// Chuyên đề giám định BHYT Phụ lục 9 (dữ liệu, thủ tục hành chính) — phần kiểm tra được bằng dữ liệu dòng chi phí của HIS.
// Các chuyên đề cần dữ liệu ngoài file (danh mục thiết bị, nhân viên y tế đa nơi, thẻ BHYT, báo cáo xuất nhập tồn phim) chưa làm ở đây.
// Là cảnh báo "cần đối chiếu hồ sơ", không tự kết luận xuất toán.
export const ADMIN_RULE_CODES: Record<string, string> = {
  ADMIN_OUTPATIENT_EXAM_ONLY: "Điều trị ngoại trú chỉ phát sinh tiền khám bệnh",
  ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: "Một nhân viên y tế thực hiện dịch vụ kỹ thuật cùng một thời điểm cho từ hai người bệnh",
  ADMIN_EXAM_OVER_65_PER_DESK: "Công khám vượt mốc sàng lọc 65 lượt/ngày theo nhóm người khám",
  ADMIN_DRUG_DAYS_OVER_LIMIT: "Số ngày dùng thuốc ngoại trú vượt giới hạn kê đơn",
  ADMIN_SARS_COV2_UNNAMED: "Xét nghiệm chẩn đoán SARS-CoV-2 dùng mã dịch vụ \"Virus\" chung, không có tên cụ thể",
};
export const ADMIN_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  ADMIN_OUTPATIENT_EXAM_ONLY: { title: ADMIN_RULE_CODES.ADMIN_OUTPATIENT_EXAM_ONLY, todo: "Hồ sơ điều trị ngoại trú nhưng chỉ có tiền khám: kiểm tra có đúng là điều trị ngoại trú (có thuốc/dịch vụ điều trị) hay chỉ là khám bệnh; sửa loại KCB trên HIS." },
  ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: { title: ADMIN_RULE_CODES.ADMIN_STAFF_SAME_TIME_MULTI_PATIENT, todo: "Đối chiếu thời gian thực hiện thật (bảng phân công, nhật ký máy). Cùng một người thực hiện cho 2 người bệnh trở lên cùng một thời điểm là bất thường; sửa thời gian hoặc người thực hiện. Căn cứ: Hỏi đáp nghiệp vụ BHYT 2026 của BHXH Việt Nam Câu 76 mục 4 (hệ thống BHXH tự cảnh báo/từ chối); ngoại lệ gây mê hồi sức trong phẫu thuật, thủ thuật theo điểm m khoản 2 Điều 10 TT 13/2012/TT-BYT, QARICA bỏ qua các dòng gây mê/gây tê/hồi sức." },
  ADMIN_EXAM_OVER_65_PER_DESK: { title: ADMIN_RULE_CODES.ADMIN_EXAM_OVER_65_PER_DESK, todo: "TT 39/2024/TT-BYT Điều 4b khoản 5: đối chiếu bàn khám thực tế, số giờ tổ chức khám, tổng lượt BHYT và ngoài BHYT, lịch sử vượt công suất và tỷ lệ đã thanh toán. Nhóm theo nhân sự chỉ là chỉ báo sàng lọc; không xác định số tiền giảm trừ từ file thiếu dữ liệu." },
  ADMIN_DRUG_DAYS_OVER_LIMIT: { title: ADMIN_RULE_CODES.ADMIN_DRUG_DAYS_OVER_LIMIT, todo: "TT 26/2025/TT-BYT Điều 6 khoản 8 (từ 01/7/2025): mỗi thuốc hóa dược kê ngoại trú tối đa 30 ngày; riêng bệnh thuộc Phụ lục VII được kê tới 90 ngày. TT 55/2025/TT-BYT Điều 8 khoản 7a (từ 01/3/2026): thuốc thang ≤30 ngày (≤5 ngày nếu bệnh cấp tính hoặc có vị thuốc từ dược liệu độc), thuốc cổ truyền/dược liệu ≤90 ngày. Đối chiếu đơn thuốc, chẩn đoán (ICD), loại thuốc, ngày hiệu lực, ngoại lệ Điều 7–9 TT26 và hướng dẫn điều trị theo TT55. Đây là cảnh báo rà soát kê đơn; chưa xác định tiền giảm trừ BHYT." },
  ADMIN_SARS_COV2_UNNAMED: { title: ADMIN_RULE_CODES.ADMIN_SARS_COV2_UNNAMED, todo: "CV 1715/BHXH-CSYT (25/7/2025) mục 4: chỉ thanh toán xét nghiệm SARS-CoV-2 có tên cụ thể (RT-PCR xác định gen, kháng nguyên mẫu đơn, Ag test nhanh, Realtime RT-PCR). Không thanh toán khi dùng các mã \"Virus test nhanh / Virus Ag/Ab miễn dịch / Virus PCR / Virus Real-time PCR\" chung. Đối chiếu mã dịch vụ với danh mục TT 23/2024 chương 24." },
};
// Mã dịch vụ \"Virus\" chung (TT 23/2024 PL1 chương 24) — CV 1715/BHXH-CSYT mục 4 nêu không thanh toán khi dùng để chẩn đoán SARS-CoV-2.
export const SARS_UNNAMED_CODES = new Set(["24.0108.1720", "24.0109.1717", "24.0111.1717", "24.0110.1717", "24.0112.1717", "24.0114.1719", "24.0115.1719"]);

// TT 26/2025/TT-BYT Phụ lục VII: bệnh, nhóm bệnh được kê đơn ngoại trú trên 30 ngày (tối đa 90). Mã ICD-10 theo tiền tố; EXCLUDE là ngoại lệ ghi trong danh mục.
export const LONG_RX_ICD_PREFIXES = ["B18.1", "B20", "B21", "B22", "B23", "B24", "Z21", "C50", "C34", "C73", "D56", "D57", "D58", "D59", "D60", "D61", "D66", "D67", "D76.2", "D86", "D89.2",
  "E03", "E05", "E20.8", "E21", "E24", "E26", "E27", "E31", "E83.0", "E87.6", "E89.0", "E10", "E11", "E12", "E13", "E14", "E22", "E23.0", "E25", "E30.1", "E35.1", "E83.1", "E85", "G70", "P05.1", "Q87.1",
  "F00", "F01", "F02", "F03", "F04", "F06", "F07", "F10", "F20", "F21", "F22", "F25", "F31", "F32", "F33", "F34", "F40", "F41", "F42", "F43.1", "F43.2", "F45", "F60", "F61", "F62", "F68",
  "F7", "F8", "F90", "F91", "F92", "F93", "F94", "F95", "F98", "F11.2", "F11.3", "F11.4", "F11.5", "F11.6", "F11.7", "F11.8", "F11.9", "F19.2", "F19.3", "F19.4", "F19.5", "F19.6", "F19.7", "F19.8",
  "G13", "G20", "G21", "G24", "G30", "G35", "G40", "G04", "G09", "G12", "G36.0", "G37.3", "G50.0", "G51.3", "G53.0", "G54", "G61", "G71", "G72", "G80", "I69", "Q03", "Q90", "Q91", "H46", "Q85.0",
  "H04.1", "H16", "H20", "H21", "H30", "H33.4", "H34.8", "H35", "H40", "H44.5", "H44.1", "T26.2", "Z94", "I20", "I21", "I22", "I23", "I25", "I31.1", "I74", "I80", "I10", "I42", "Q25.7", "Q26",
  "J45", "J84", "C96.6", "J17.2", "K75.4", "K74.3", "K59.0", "K25", "K26", "Q44.2", "Q44.4", "Q44.5", "Q44.6", "Q44.7", "S35.3", "K76.0", "K76.6", "K76.9", "E80.5", "E72.2", "K80", "I82.0", "I81", "R18", "K83.5", "D73.1", "K71.0", "E74.0", "R16.0", "R77.0", "K86.2", "K21.0",
  "L10", "L12", "L13.0", "L14", "L20", "L30", "L26", "L40", "L44.0", "L52", "L88", "L98.4", "L41", "L50",
  "M32", "M02.8", "M02.9", "M05", "M07.3", "M10", "M11", "M16", "M17", "M30", "M31", "M33", "M34", "M35", "M43", "M45", "M47", "M50", "M75", "M80", "M84.1", "M84.4", "M85.0", "M86", "M87.0", "M89.0", "M90.7", "M95",
  "M00", "M03", "M06", "M08", "M09", "M13", "M15", "M18", "M19", "M24", "M36", "M49", "M51", "M53", "M54", "M60", "M61", "M65", "M79.3", "M79.7", "M81", "M82", "M83", "M88",
  "N01", "N02", "N03", "N04", "N08", "N18", "N06", "N07", "N20", "N25", "N13", "D69.0", "N92.2", "T95"];
const LONG_RX_EXCLUDE = ["E10.0", "E10.1", "E11.0", "E11.1", "E12.0", "E12.1", "E13.0", "E13.1", "E14.0", "E14.1"];
export const isLongRxIcd = (code: string) => { const c = code.trim().toUpperCase(); return !LONG_RX_EXCLUDE.some((x) => icdMatches(c, x)) && LONG_RX_ICD_PREFIXES.some((p) => icdMatches(c, p)); };

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
import { lineAmount as amountOf } from "./bhyt-excess";
const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amountOf(l), description,
});
const EXAM = /^kham( |$)/;
export const isAdminExamLine = (l: ReviewLine) => EXAM.test(norm(l));
const HANDS_ON = /^(kham|chup|sieu am|noi soi|phau thuat|thu thuat|dien tim|dien nao|nan |bo bot|xoa bop|cham cuu|dat |rach |khau )/;
/** Ngoại lệ gây mê hồi sức trong phẫu thuật, thủ thuật: điểm m khoản 2 Điều 10 TT 13/2012/TT-BYT (Hỏi đáp nghiệp vụ BHYT 2026 Câu 76). */
const ANESTHESIA = /(gay me|gay te|hoi suc|vo cam)/;
export const MAX_EXAMS_PER_DESK_DAY = 65;

export function runAdminChecks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(ADMIN_RULE_CODES));
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }

  // Xét nghiệm SARS-CoV-2 dùng mã "Virus" chung (tên dòng nêu SARS-CoV-2/COVID thì mới cảnh báo, tránh bắt nhầm xét nghiệm virus khác).
  for (const l of lines) {
    const code = (l.item_code ?? "").trim().replace(/^'/, "");
    if (SARS_UNNAMED_CODES.has(code)) R.ok("ADMIN_SARS_COV2_UNNAMED");
    if (SARS_UNNAMED_CODES.has(code) && /(sars|cov ?2|covid|corona|ncov)/.test(norm(l))) out.push(mk(l, "ADMIN_SARS_COV2_UNNAMED", "HIGH", `Mã ${code} là mã "Virus" chung; xét nghiệm chẩn đoán SARS-CoV-2 phải dùng mã có tên cụ thể (CV 1715/BHXH-CSYT mục 4).`));
  }

  // TT 26/2025: số ngày dùng mỗi thuốc ngoại trú ≤ 30 (≤ 90 với bệnh thuộc Phụ lục VII).
  for (const g of byCase.values()) {
    const vk = visitKind(g.find((l) => l.visit_type)?.visit_type);
    if (!OUTPATIENT_PRESCRIBING_KINDS.has(vk)) continue;
    for (const l of g) { if (l.drug_days == null) { if (/thuoc|vien|ong|chai|goi/.test(norm(l))) R.noData("ADMIN_DRUG_DAYS_OVER_LIMIT", "Dòng thuốc ngoại trú thiếu số ngày dùng"); } else R.ok("ADMIN_DRUG_DAYS_OVER_LIMIT"); }
    const codes = [...new Set(g.flatMap((l) => (l.icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean)))];
    const longIcd = codes.some(isLongRxIcd);
    for (const l of g) {
      if (l.drug_days == null) continue;
      const k = norm(l);
      // TT 55/2025/TT-BYT Điều 8 khoản 7a (từ 01/3/2026): thuốc thang ≤30 ngày; thuốc cổ truyền dạng bào chế truyền thống/hiện đại và thuốc dược liệu ≤90 ngày.
      const thang = /(^|\b)thuoc thang\b|^thang\b/.test(k);
      const herbal = !thang && /(thuoc co truyen|duoc lieu|\bycht?\b|y hoc co truyen)/.test(k);
      const limit = thang ? 30 : herbal || longIcd ? 90 : 30;
      if (l.drug_days <= limit) continue;
      const maybeHerbal = limit === 30 && !thang && l.drug_days <= 90;
      out.push({ ...mk(l, "ADMIN_DRUG_DAYS_OVER_LIMIT", "LOW", `Thuốc kê ${l.drug_days} ngày, vượt giới hạn ${limit} ngày/thuốc ngoại trú (TT 26/2025/TT-BYT${thang ? "; TT 55/2025/TT-BYT: thuốc thang tối đa 30 ngày" : ""})${maybeHerbal ? ". Nếu đây là thuốc cổ truyền/dược liệu thì được kê tới 90 ngày theo TT 55/2025/TT-BYT (từ 01/3/2026) — kiểm tra loại thuốc" : ""}. Cần đối chiếu ngoại lệ và hiệu lực; chưa xác định tiền giảm trừ.`), amount_at_risk: null });
    }
  }

  // Ngoại trú (loại KCB 02) mà mọi dòng đều là công khám.
  for (const g of byCase.values()) {
    const first = g.find((l) => l.visit_type);
    if (!first) { R.noData("ADMIN_OUTPATIENT_EXAM_ONLY", "Ca không có loại KCB"); continue; }
    if (visitKind(first.visit_type) !== "OUTPATIENT") continue;
    // Dòng không có tên dịch vụ có thể là thuốc/dịch vụ điều trị → không đủ dữ liệu để kết luận "chỉ có công khám".
    const named = g.filter((l) => norm(l));
    if (named.length !== g.length) R.noData("ADMIN_OUTPATIENT_EXAM_ONLY", "Ca có dòng không có tên dịch vụ"); else R.ok("ADMIN_OUTPATIENT_EXAM_ONLY");
    if (named.length && named.length === g.length && named.every((l) => EXAM.test(norm(l)))) out.push(mk(named[0], "ADMIN_OUTPATIENT_EXAM_ONLY", "LOW", `Loại KCB ${first.visit_type} (điều trị ngoại trú) nhưng ca chỉ có ${named.length} dòng công khám, không có thuốc/dịch vụ điều trị.`));
  }

  // Một người thực hiện, cùng thời điểm THỰC HIỆN (NGAY_TH_YL đến phút), từ hai người bệnh trở lên. Giờ chỉ định (NGAY_YL) không thay được giờ thực hiện.
  const slots = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (l.performing_staff && HANDS_ON.test(norm(l))) { if (!l.exec_at || l.exec_at.length <= 10) R.noData("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT", "Thiếu giờ THỰC HIỆN đến phút (NGAY_TH_YL); không thay bằng giờ chỉ định NGAY_YL"); else if (!l.patient_code) R.noData("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT", "Thiếu mã người bệnh"); else R.ok("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"); }
    if (!l.performing_staff || !l.exec_at || l.exec_at.length <= 10 || !HANDS_ON.test(norm(l)) || ANESTHESIA.test(norm(l))) continue;
    const k = `${l.performing_staff.trim().toLowerCase()}|${l.exec_at}`;
    slots.set(k, [...(slots.get(k) ?? []), l]);
  }
  for (let ls of slots.values()) {
    // Người bệnh khác nhau chỉ xác định bằng MÃ NGƯỜI BỆNH; MA_LK khác nhau có thể vẫn là một người (nhiều đợt). Thiếu MA_BN → không kết luận.
    ls = ls.filter((l) => !!l.patient_code);
    const cases = new Set(ls.map((l) => l.patient_code!.toLowerCase()));
    if (cases.size < 2) continue;
    const seen = new Set<string>();
    for (const l of ls) { const c = l.patient_code!.toLowerCase(); if (seen.has(c)) continue; seen.add(c); if (seen.size > 1) out.push(mk(l, "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT", "MEDIUM", `${l.performing_staff} thực hiện "${l.item_name}" lúc ${(l.exec_at ?? "").replace("T", " ")} trong khi cùng thời điểm đã có ${cases.size} người bệnh khác nhau (thời điểm y lệnh làm gần đúng thời điểm thực hiện).`)); }
  }

  // Công khám của một bàn khám (người khám + khoa) trong một ngày.
  const desks = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (!EXAM.test(norm(l))) continue;
    const who = (l.performing_staff ?? l.ordering_staff ?? "").trim().toLowerCase();
    if (!l.order_date || !who) { R.noData("ADMIN_EXAM_OVER_65_PER_DESK", !l.order_date ? "Công khám thiếu ngày" : "Công khám thiếu người khám"); continue; }
    // TT 39/2024 Điều 2 khoản 1, 4: khám trước 01/01/2025 áp dụng văn bản cũ (chưa đọc) → không kết luận.
    if (l.order_date < "2025-01-01") { R.noRef("ADMIN_EXAM_OVER_65_PER_DESK", "Khám trước 01/01/2025: áp dụng văn bản trước TT 39/2024 (Điều 2 khoản 4), chưa đọc nên không kết luận"); continue; }
    // Evidence describes the screening predicate, not a confirmed payment violation.
    if (qtyOf(l) === null) { R.noData("ADMIN_EXAM_OVER_65_PER_DESK", "Thiếu số lượng lượt khám"); continue; }
    R.ok("ADMIN_EXAM_OVER_65_PER_DESK");
    const k = `${who}|${(l.department ?? "").toLowerCase()}|${l.order_date}`;
    desks.set(k, [...(desks.get(k) ?? []), l]);
  }
  for (const ls0 of desks.values()) {
    // Lượt thứ 66 trở đi theo TRÌNH TỰ THỜI GIAN (giờ y lệnh nếu có, rồi mã dòng) — không theo thứ tự dòng trong file, để kết quả không phụ thuộc cách sắp/chia file.
    const ls = [...ls0].sort((a, b) => ((a.order_at ?? a.order_date ?? "") < (b.order_at ?? b.order_date ?? "") ? -1 : (a.order_at ?? a.order_date ?? "") > (b.order_at ?? b.order_date ?? "") ? 1 : (a.line_id ?? "") < (b.line_id ?? "") ? -1 : (a.line_id ?? "") > (b.line_id ?? "") ? 1 : 0));
    const qty = ls.reduce((n, l) => n + (qtyOf(l) ?? 0), 0); // cận dưới: dòng thiếu số lượng không được đếm
    if (qty <= MAX_EXAMS_PER_DESK_DAY) continue;
    let run = 0;
    for (const l of ls) { const q = qtyOf(l); if (q === null) continue; run += q; if (run > MAX_EXAMS_PER_DESK_DAY) out.push({ ...mk(l, "ADMIN_EXAM_OVER_65_PER_DESK", "LOW", `Nhóm người khám ${l.performing_staff ?? l.ordering_staff} ngày ${l.order_date} có ${qty} lượt ghi nhận, vượt mốc sàng lọc 65 lượt/8 giờ. Chưa xác định bàn khám thực tế, tổng giờ hoạt động, lượt ngoài BHYT và lịch sử vượt công suất; cần đối chiếu TT 39/2024 Điều 4b khoản 5, không xác định tiền giảm trừ.`), amount_at_risk: null }); }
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

/** Số dòng thao tác của quy tắc ADMIN_STAFF_SAME_TIME_MULTI_PATIENT không đánh giá được vì thiếu mã người bệnh. */
export function countStaffSameTimeUnassessable(lines: ReviewLine[]): number {
  return lines.filter((l) => l.performing_staff && l.exec_at && l.exec_at.length > 10 && HANDS_ON.test(norm(l)) && !l.patient_code).length;
}
