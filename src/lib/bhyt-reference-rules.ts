import { qtyOf } from "./bhyt-excess";
import { sameDoneDayOrUnknown } from "./bhyt-same-day";
import { isDrugGroup, isProcedureGroup, isSupplyGroup, maNhomKind } from "./bhyt-ma-nhom";
import { equipRequiredActive, equipRequiredKey } from "./bhyt-reference-data";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { normHeader } from "./technique-sources";
import { icdMatches } from "./bhyt-review-engine";
import { tt24Applicability } from "./bhyt-legal-versions";
import { visitKind } from "./bhyt-data-quality";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import type { Grade, ReferenceItem } from "./bhyt-reference-data";
import { DRUG_GRADE_RULES } from "./bhyt-drug-grade-data";

// Chuyên đề cần nguồn dữ liệu bổ sung (PL6–PL9): hạng bệnh viện, danh mục thuốc/VTYT/thiết bị của cơ sở, xuất nhập tồn phim, nhân viên y tế, thẻ BHYT, kết quả xét nghiệm.
// Mỗi nhóm quy tắc CHỈ chạy khi có đủ nguồn của nó (danh mục chưa nạp / file không có cột thì bỏ qua, không kết luận). Là cảnh báo cần đối chiếu hồ sơ.
export type StaffDirectory = { size: number; known: (code: string) => boolean; licenseExpiry: (code: string) => string | null };
export type ReferenceContext = { items: ReferenceItem[]; staff?: StaffDirectory };

export const REFERENCE_RULE_CODES: Record<string, string> = {
  REF_DRUG_NOT_IN_CATALOG: "Thuốc không có trong danh mục thuốc của cơ sở",
  REF_DRUG_WRONG_GRADE: "Thuốc sử dụng không đúng hạng bệnh viện",
  REF_VTYT_NOT_IN_CATALOG: "VTYT không có trong danh mục VTYT của cơ sở",
  REF_VTYT_PAY_SEPARATELY: "VTYT ghi chú không thanh toán riêng nhưng đề nghị thanh toán",
  REF_VTYT_NO_PROCEDURE: "VTYT ngoài cơ cấu giá phẫu thuật/thủ thuật nhưng ca không có phẫu thuật/thủ thuật",
  REF_VTYT_OVER_LIMIT: "Thuốc/VTYT vượt định mức theo danh mục của cơ sở",
  REF_EQUIP_UNKNOWN_DEVICE: "Mã máy không có trong danh mục thiết bị",
  REF_EQUIP_NO_DEVICE: "Dịch vụ cận lâm sàng không có mã máy thực hiện",
  REF_EQUIP_INSPECTION_EXPIRED: "Thực hiện bằng máy đã hết hạn kiểm định",
  REF_EQUIP_OVER_CAPACITY: "Số lượt thực hiện của máy trong ngày vượt công suất",
  REF_FILM_OVER_STOCK: "Số phim đề nghị thanh toán vượt số phim sử dụng trong báo cáo xuất nhập tồn",
  REF_STAFF_UNKNOWN: "Mã nhân viên y tế không có trong danh mục nhân viên của cơ sở",
  REF_STAFF_LICENSE_EXPIRED: "Nhân viên y tế thực hiện khi chứng chỉ hành nghề đã hết hạn",
  REF_STAFF_OTHER_SITE: "Đối chiếu đăng ký hành nghề tại nhiều cơ sở",
  REF_STAFF_OUT_OF_SCOPE: "Người hành nghề thực hiện kỹ thuật ngoài phạm vi hành nghề",
  REF_CARD_OUTSIDE_VALIDITY: "Ngày khám nằm ngoài thời hạn giá trị thẻ BHYT",
  REF_CARD_MULTI_PER_PATIENT: "Một người bệnh dùng nhiều thẻ BHYT trong cùng thời gian",
  REF_LAB_ALBUMIN_ABOVE_THRESHOLD: "Albumin truyền khi albumin máu trên 2,5 g/dl",
  REF_LAB_METFORMIN_LOW_EGFR: "Metformin khi độ lọc cầu thận ước tính dưới 60",
  REF_GRADE_ZOLEDRONIC: "Zoledronic acid không đúng hạng bệnh viện theo chỉ định",
  REF_PTTT_NO_ANESTHESIA_PRICE: "Gây tê tính kèm phẫu thuật chưa có giá gây tê",
  REF_PTTT_GT_PRICE_AVAILABLE: "Phẫu thuật có gây tê nhưng thanh toán mã không GT (giá gây mê cao hơn giá gây tê)",
  REF_DRUG_GRADE_CONDITION: "Thuốc có điều kiện thanh toán theo hạng bệnh viện, cơ sở không thuộc hạng được thanh toán",
};
export const REFERENCE_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  REF_DRUG_NOT_IN_CATALOG: { title: REFERENCE_RULE_CODES.REF_DRUG_NOT_IN_CATALOG, todo: "Kiểm tra mã thuốc trên HIS với danh mục thuốc đã trúng thầu/được phê duyệt của cơ sở; thuốc không có trong danh mục thì không thanh toán." },
  REF_DRUG_WRONG_GRADE: { title: REFERENCE_RULE_CODES.REF_DRUG_WRONG_GRADE, todo: "Thuốc chỉ được quỹ BHYT thanh toán ở hạng bệnh viện quy định (TT 20/2022/TT-BYT); đối chiếu hạng cơ sở và điều kiện thanh toán. Lưu ý: TT 37/2024 Điều 8 khoản 2 và CV 3293/BYT-BH (4.1) cho phép dùng thuốc vượt hạng nếu cơ sở có văn bản chứng minh cụ thể từng thuốc (kỹ thuật/bệnh, mức độ, vì sao thay thuốc cùng hạng); cơ sở cấp phép lần đầu từ 01/01/2025 tạm xếp cấp cơ bản được dùng danh mục như hạng II (CV 1715 mục 5a)." },
  REF_VTYT_NOT_IN_CATALOG: { title: REFERENCE_RULE_CODES.REF_VTYT_NOT_IN_CATALOG, todo: "Đối chiếu mã VTYT với danh mục VTYT của cơ sở; không có trong danh mục thì không thanh toán." },
  REF_VTYT_PAY_SEPARATELY: { title: REFERENCE_RULE_CODES.REF_VTYT_PAY_SEPARATELY, todo: "VTYT/thiết bị y tế này đã nằm trong cơ cấu giá dịch vụ nên không thanh toán riêng; giảm trừ. Lưu ý: TT 24/2025/TT-BYT bãi bỏ cụm 'Không thanh toán riêng' ở cột Ghi chú Phụ lục 01 TT 04/2017 từ 01/9/2025 (áp dụng cả đợt điều trị nếu ra viện từ ngày này) — với ca từ mốc đó, chỉ giảm trừ khi thiết bị đã thực sự được tính trong giá DVKT/ngày giường/khám bệnh, không dựa riêng ghi chú cũ." },
  REF_VTYT_NO_PROCEDURE: { title: REFERENCE_RULE_CODES.REF_VTYT_NO_PROCEDURE, todo: "VTYT chỉ được thanh toán riêng khi dịch vụ ghi chú 'chưa bao gồm' được thực hiện; ca không có phẫu thuật/thủ thuật thì giảm trừ." },
  REF_VTYT_OVER_LIMIT: { title: REFERENCE_RULE_CODES.REF_VTYT_OVER_LIMIT, todo: "Số lượng vượt định mức/ca của danh mục; rà chỉ định và số lượng thực dùng." },
  REF_EQUIP_UNKNOWN_DEVICE: { title: REFERENCE_RULE_CODES.REF_EQUIP_UNKNOWN_DEVICE, todo: "Mã máy không thuộc danh mục thiết bị đã đăng ký (trường MA_MAY, QĐ 3176/QĐ-BYT); sửa mã máy hoặc bổ sung danh mục thiết bị. Chỉ cảnh báo, không tính tiền: NĐ 188/2025/NĐ-CP Điều 26, 34, 35 không có khoản từ chối thanh toán vì sai/thiếu mã máy; Hỏi đáp nghiệp vụ BHYT 2026 của BHXH Việt Nam Câu 42, 43 chỉ nêu đối chiếu mã máy với Mẫu 06/DM và trả lại danh mục để sửa." },
  REF_EQUIP_NO_DEVICE: { title: REFERENCE_RULE_CODES.REF_EQUIP_NO_DEVICE, todo: "Dịch vụ xét nghiệm/chẩn đoán hình ảnh phải có mã máy thực hiện (trường MA_MAY, QĐ 3176/QĐ-BYT); bổ sung mã máy trên HIS. Chỉ cảnh báo, không tính tiền: đây là lỗi dữ liệu; NĐ 188/2025/NĐ-CP Điều 26, 34, 35 không có khoản từ chối thanh toán vì thiếu mã máy (Hỏi đáp nghiệp vụ BHYT 2026 Câu 42, 43)." },
  REF_EQUIP_INSPECTION_EXPIRED: { title: REFERENCE_RULE_CODES.REF_EQUIP_INSPECTION_EXPIRED, todo: "Máy hết hạn kiểm định tại ngày thực hiện: kiểm tra biên bản kiểm định/hiệu chuẩn. Chỉ cảnh báo, không tính tiền: Hỏi đáp nghiệp vụ BHYT 2026 của BHXH Việt Nam Câu 42 ghi thiết bị chưa/hết hạn kiểm định thì BHXH trả lại Mẫu 06/DM để cơ sở sửa, không nêu từ chối toàn bộ chi phí dòng." },
  REF_EQUIP_OVER_CAPACITY: { title: REFERENCE_RULE_CODES.REF_EQUIP_OVER_CAPACITY, todo: "Số lượt trong ngày vượt công suất tối đa khai cho máy; rà log máy và số lượt thực tế. Căn cứ: khoản 6 Điều 4d TT 35/2016/TT-BYT, sửa đổi tại khoản 4 Điều 1 TT 39/2024/TT-BYT (Hỏi đáp nghiệp vụ BHYT 2026 Câu 67): số ca tối đa tính theo QUÝ (định mức/8 × giờ làm việc × ngày làm việc × số máy × 120%); phần vượt VẪN được thanh toán theo giá không gồm tiền lương: siêu âm 55%, X-quang thường/số hóa 85%, CT đến 32 dãy 95%, MRI 97%. Tiền ước tính = số lượt vượt × đơn giá × phần bị bỏ (45%, 15%, 5%, 3%); loại máy khác không tính tiền. Khoản 7 cùng Điều: chỉ áp giữa BHXH và cơ sở, không tính vào phần người bệnh cùng chi trả." },
  REF_FILM_OVER_STOCK: { title: REFERENCE_RULE_CODES.REF_FILM_OVER_STOCK, todo: "Số phim thanh toán trong tháng vượt số phim sử dụng theo báo cáo xuất nhập tồn; giảm trừ phần chênh." },
  REF_STAFF_UNKNOWN: { title: REFERENCE_RULE_CODES.REF_STAFF_UNKNOWN, todo: "Mã nhân viên y tế không có trong danh mục nhân viên đã nạp vào QARICA; cập nhật danh mục hoặc sửa mã trên HIS. Chỉ cảnh báo, không tính tiền: BHXH đối chiếu với Danh mục nhân lực KCB BHYT Mẫu 02/DM gửi lên hệ thống (Hỏi đáp nghiệp vụ BHYT 2026 Câu 76), không phải danh mục nội bộ; thiếu bản ghi trong QARICA chưa có nghĩa là không có trong Mẫu 02/DM." },
  REF_STAFF_LICENSE_EXPIRED: { title: REFERENCE_RULE_CODES.REF_STAFF_LICENSE_EXPIRED, todo: "Chứng chỉ hành nghề hết hạn tại ngày thực hiện: kiểm tra gia hạn/giấy phép hành nghề; không đủ điều kiện thì giảm trừ chi phí người đó thực hiện." },
  REF_STAFF_OTHER_SITE: { title: REFERENCE_RULE_CODES.REF_STAFF_OTHER_SITE, todo: "Điều 36 Luật KCB 15/2023/QH15 cho phép đăng ký tại nhiều cơ sở nếu không trùng thời gian hành nghề. Trùng ngày đăng ký không chứng minh trùng giờ thực tế; đối chiếu lịch đăng ký, bảng phân công và chấm công." },
  REF_STAFF_OUT_OF_SCOPE: { title: REFERENCE_RULE_CODES.REF_STAFF_OUT_OF_SCOPE, todo: "Kỹ thuật không có trong danh mục phạm vi hành nghề (TT 32/2023/TT-BYT) của chức danh/chuyên khoa đã cấu hình. Chưa phải vi phạm: theo khoản 3 Điều 10 NĐ 96/2023/NĐ-CP, CV 3231/BYT-KCB (mục 1.1) và CV 1715/BHXH-CSYT (mục 1a), người chịu trách nhiệm chuyên môn được cho phép bằng văn bản người hành nghề thực hiện kỹ thuật trong danh mục BYT khi có chứng chỉ/chứng nhận đào tạo hoặc chuyển giao kỹ thuật phù hợp (giấy chứng nhận cập nhật kiến thức y khoa liên tục không dùng làm căn cứ). Cần có: quyết định cho phép bằng văn bản + chứng nhận đào tạo ghi rõ kỹ thuật. Chỉ định cận lâm sàng không bị giới hạn bởi phạm vi này. Điều dưỡng, kỹ thuật dấu (*) Phụ lục XII: TT 25/2026/TT-BYT (30/6/2026) cho phép người chịu trách nhiệm chuyên môn quyết định bằng văn bản đến hết 31/12/2029; từ 01/01/2030 chỉ điều dưỡng có văn bằng chuyên khoa hoặc đại học trở lên được đào tạo bổ sung." },
  REF_CARD_OUTSIDE_VALIDITY: { title: REFERENCE_RULE_CODES.REF_CARD_OUTSIDE_VALIDITY, todo: "Đối chiếu giá trị thẻ trên cổng tiếp nhận; thẻ hết hạn/chưa có hiệu lực tại ngày khám thì không thanh toán BHYT." },
  REF_CARD_MULTI_PER_PATIENT: { title: REFERENCE_RULE_CODES.REF_CARD_MULTI_PER_PATIENT, todo: "Cùng một người bệnh dùng nhiều mã thẻ trong cùng giai đoạn; kiểm tra thẻ nào đúng và loại bỏ lượt khám dùng thẻ sai." },
  REF_LAB_ALBUMIN_ABOVE_THRESHOLD: { title: REFERENCE_RULE_CODES.REF_LAB_ALBUMIN_ABOVE_THRESHOLD, todo: "VBHN 15/VBHN-BYT Phụ lục I STT 463: albumin thanh toán khi albumin máu ≤ 2,5 g/dl hoặc sốc hoặc hội chứng suy hô hấp tiến triển. Chỉ cảnh báo, không tính tiền: QARICA không đối chiếu được thời điểm xét nghiệm với thời điểm truyền, và sốc/ARDS không mã ICD vẫn bị báo; đối chiếu bệnh án." },
  REF_LAB_METFORMIN_LOW_EGFR: { title: REFERENCE_RULE_CODES.REF_LAB_METFORMIN_LOW_EGFR, todo: "Metformin chống chỉ định suy thận (độ thanh thải creatinin < 60 ml/phút theo tài liệu hướng dẫn). eGFR ở đây là ước tính CKD-EPI 2021 từ creatinin, tuổi, giới — cần đối chiếu độ thanh thải thực tế. Chỉ cảnh báo, không tính tiền: VBHN 15/VBHN-BYT Phụ lục I STT 795 không nêu điều kiện thanh toán cho metformin; ngưỡng là chống chỉ định theo hướng dẫn sử dụng, không phải căn cứ từ chối." },
  REF_PTTT_GT_PRICE_AVAILABLE: { title: REFERENCE_RULE_CODES.REF_PTTT_GT_PRICE_AVAILABLE, todo: "Phẫu thuật này có mã tương đương đuôi _GT (giá theo phương pháp gây tê, thấp hơn mã không GT là giá gây mê). Ca có dịch vụ gây tê nhưng đang thanh toán mã không GT: đối chiếu phương pháp vô cảm thực tế trong hồ sơ; nếu là gây tê thì chuyển sang mã _GT. Số tiền chênh lệch là hiệu hai mức giá theo bảng giá hiện hành (không có trong file HIS nên chưa ước tính)." },
  REF_PTTT_NO_ANESTHESIA_PRICE: { title: REFERENCE_RULE_CODES.REF_PTTT_NO_ANESTHESIA_PRICE, todo: "Phẫu thuật này đã có giá gây mê nhưng chưa có giá gây tê trong bảng giá của tỉnh: không thanh toán riêng khoản gây tê. Đối chiếu hình thức vô cảm thực tế; nếu là gây mê thì ghi đúng dịch vụ gây mê." },
  REF_DRUG_GRADE_CONDITION: { title: REFERENCE_RULE_CODES.REF_DRUG_GRADE_CONDITION, todo: "TT 20/2022 (Phụ lục I, cột ghi chú): thuốc chỉ được quỹ BHYT thanh toán khi dùng tại bệnh viện đúng hạng quy định (hoặc loại hình chuyên khoa nêu trong ngoại lệ). Đối chiếu hạng/loại hình cơ sở; nếu không thuộc diện được thanh toán và cơ sở không có văn bản chứng minh dùng thuốc vượt hạng (TT 37/2024 Điều 8 khoản 2; CV 3293/BYT-BH 4.1) thì xuất toán tiền thuốc. Cơ sở cấp phép lần đầu từ 01/01/2025 tạm xếp cấp cơ bản dùng danh mục như hạng II (CV 1715 mục 5a)." },
  REF_GRADE_ZOLEDRONIC: { title: REFERENCE_RULE_CODES.REF_GRADE_ZOLEDRONIC, todo: "TT 20/2022: zoledronic được thanh toán cho ung thư di căn xương ở bệnh viện hạng ĐB, I, II; loãng xương chỉ ở hạng ĐB, I (bệnh viện lão khoa TW, khoa cơ xương khớp)." },
};

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
/** Tỷ lệ giá được thanh toán cho số ca vượt định mức CĐHA (khoản 6 Điều 4d TT 35/2016, sửa tại khoản 4 Điều 1 TT 39/2024). null = không thuộc 5 nhóm. */
export function overCapacityPaidRate(l: ReviewLine): number | null {
  const k = norm(l);
  if (/cong huong tu|\bmri\b/.test(k)) return 0.97;
  if (/cat lop|\bct\b|ct scanner/.test(k)) return /(64|128|256|320) day/.test(k) ? null : 0.95;
  if (/sieu am/.test(k)) return /(noi soi|trong long mach|can thiep)/.test(k) ? null : 0.55;
  if (/x ?quang/.test(k)) return 0.85;
  return null;
}
const unitAmountOf = (l: ReviewLine): number | null => { const a = amountOf(l); const q = l.quantity; return a === null || !q || q <= 0 ? null : a / q; };
/** Cùng ngày y lệnh; nếu một trong hai thiếu ngày thì coi là CHƯA LOẠI TRỪ (cần đối chiếu), không kết luận khác ngày. */
// Cùng ngày THỰC HIỆN (NGAY_TH_YL); thiếu ngày thực hiện mới dùng ngày y lệnh; thiếu cả hai thì coi là có thể cùng ngày.
const sameDayOrUnknown = sameDoneDayOrUnknown;
import { lineAmount as amountOf } from "./bhyt-excess";
const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null = amountOf(l)): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amount, description,
});
const icdListOf = (l: ReviewLine) => (l.icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
const DRUG_GROUPS = { has: (g: string) => isDrugGroup(g) }; const VTYT_GROUPS = { has: (g: string) => isSupplyGroup(g) }; const LAB_IMAGING_GROUPS = { has: (g: string) => { const k = maNhomKind(g); return k === "LAB" || k === "IMAGING"; } }; // theo bảng MA_NHOM chung (bhyt-ma-nhom.ts); mã chưa xác minh → không thuộc nhóm nào
const lc = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/** Độ lọc cầu thận ước tính CKD-EPI 2021 (ml/phút/1,73 m²). Creatinin: µmol/L hoặc mg/dl (giá trị < 20 coi là mg/dl). */
export function egfrCkdEpi2021(creatinine: number, ageYears: number, female: boolean): number {
  const scr = creatinine < 20 ? creatinine : creatinine / 88.4;
  const k = female ? 0.7 : 0.9; const a = female ? -0.241 : -0.302;
  return 142 * Math.min(scr / k, 1) ** a * Math.max(scr / k, 1) ** -1.2 * 0.9938 ** ageYears * (female ? 1.012 : 1);
}
const albuminG_dl = (v: number) => (v > 10 ? v / 10 : v); // g/L → g/dl

const REF_EXEC_CODES = Object.keys(REFERENCE_RULE_CODES).filter((c) => c !== "REF_STAFF_OUT_OF_SCOPE");
export function runReferenceChecks(lines: ReviewLine[], ref: ReferenceContext, rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...REF_EXEC_CODES);
  const out: FindingDraft[] = [];
  const by = (kind: string) => ref.items.filter((i) => i.kind === kind);
  const grade = (by("HOSPITAL_PROFILE")[0]?.attrs?.grade as Grade | undefined) ?? null;
  const drugs = new Map(by("DRUG_CATALOG").filter((i) => i.code).map((i) => [lc(i.code), i]));
  const vtyts = new Map(by("VTYT_CATALOG").filter((i) => i.code).map((i) => [lc(i.code), i]));
  // QĐ 3556/3176 (MA_MAY): hệ thống nhiều máy ghi tất cả serial cách nhau dấu ";" → tách từng mã để đối chiếu.
  const splitDevices = (v: string) => v.split(";").map((x) => x.trim()).filter(Boolean);
  // Một mã máy có thể có nhiều bản ghi (nhiều giai đoạn hiệu lực): giữ tất cả, chọn theo ngày thực hiện.
  const equip = new Map<string, ReferenceItem[]>();
  for (const i of by("EQUIPMENT")) for (const c of splitDevices(i.code ?? "")) { if (!c) continue; equip.set(lc(c), [...(equip.get(lc(c)) ?? []), i]); }
  // Danh sách DVKT bắt buộc mã máy (cấu hình theo tổ chức, có hiệu lực từ/đến). Chưa nạp → giữ cách cũ (mọi xét nghiệm/CĐHA).
  const equipReq = by("EQUIP_REQUIRED").filter((i) => i.code);
  const equipReqByKey = new Map<string, ReferenceItem[]>();
  for (const i of equipReq) { const k = equipRequiredKey(i.code); equipReqByKey.set(k, [...(equipReqByKey.get(k) ?? []), i]); }
  const noTe = new Set(by("NO_ANESTHESIA_PRICE").flatMap((i) => [lc(i.code)]));
  const gtTwin = new Set(by("ANESTHESIA_GT_TWIN").flatMap((i) => [lc(i.code)]));
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }

  for (const g of byCase.values()) {
    const keyed = g.map((l) => ({ l, k: norm(l) }));
    // Định mức/ca của VTYT tính trên TỔNG số lượng cùng mã trong ca (nhiều dòng cùng mã không được né định mức); báo một lần cho mỗi mã.
    const vtytQty = new Map<string, number>(); const vtytOverDone = new Set<string>();
    for (const x of g) if (VTYT_GROUPS.has(x.group_code ?? "") && x.quantity != null && Number.isFinite(x.quantity) && x.quantity > 0) vtytQty.set(lc(x.item_code), (vtytQty.get(lc(x.item_code)) ?? 0) + x.quantity);
    const hasProcedure = g.some((l) => isProcedureGroup(l.group_code) || /^(phau thuat|thu thuat)/.test(norm(l)));
    for (const { l, k } of keyed) {
      const code = lc(l.item_code);
      const isDrugL = DRUG_GROUPS.has(l.group_code ?? ""), isVtytL = VTYT_GROUPS.has(l.group_code ?? "");
      if (isDrugL) { if (!drugs.size) { R.noRef("REF_DRUG_NOT_IN_CATALOG", "Chưa nạp danh mục thuốc của cơ sở"); R.noRef("REF_VTYT_OVER_LIMIT", "Chưa nạp danh mục thuốc/VTYT của cơ sở"); } else { R.ok("REF_DRUG_NOT_IN_CATALOG"); if (drugs.has(code)) { if (!grade) R.noRef("REF_DRUG_WRONG_GRADE", "Chưa khai báo hạng bệnh viện"); else R.ok("REF_DRUG_WRONG_GRADE"); if (l.quantity == null) R.noData("REF_VTYT_OVER_LIMIT", "Thiếu số lượng"); else R.ok("REF_VTYT_OVER_LIMIT"); } } }
      if (isVtytL) { if (!vtyts.size) { for (const c of ["REF_VTYT_NOT_IN_CATALOG", "REF_VTYT_PAY_SEPARATELY", "REF_VTYT_NO_PROCEDURE", "REF_VTYT_OVER_LIMIT"]) R.noRef(c, "Chưa nạp danh mục VTYT của cơ sở"); } else { R.ok("REF_VTYT_NOT_IN_CATALOG"); if (vtyts.has(code)) { { const ap = tt24Applicability(l); if (ap.applies === null) R.noData("REF_VTYT_PAY_SEPARATELY", ap.reason); else R.ok("REF_VTYT_PAY_SEPARATELY"); } R.ok("REF_VTYT_NO_PROCEDURE"); if (l.quantity == null) R.noData("REF_VTYT_OVER_LIMIT", "Thiếu số lượng"); else R.ok("REF_VTYT_OVER_LIMIT"); } } }
      if (/^gay te/.test(k)) { if (!noTe.size) R.noRef("REF_PTTT_NO_ANESTHESIA_PRICE", "Chưa nạp danh sách phẫu thuật chưa có giá gây tê"); else R.ok("REF_PTTT_NO_ANESTHESIA_PRICE"); }
      if (isProcedureGroup(l.group_code) || gtTwin.has(code)) { if (!gtTwin.size) R.noRef("REF_PTTT_GT_PRICE_AVAILABLE", "Chưa nạp danh sách mã có bản _GT"); else R.ok("REF_PTTT_GT_PRICE_AVAILABLE"); }
      if (isDrugL || !l.group_code) { if (DRUG_GRADE_RULES.some((x) => new RegExp(`(^|[^a-z])${x.key}`).test(k))) { if (!grade) R.noRef("REF_DRUG_GRADE_CONDITION", "Chưa khai báo hạng bệnh viện"); else R.ok("REF_DRUG_GRADE_CONDITION"); } }
      if (/zoledron/.test(k)) { if (!grade) R.noRef("REF_GRADE_ZOLEDRONIC", "Chưa khai báo hạng bệnh viện"); else if (!icdListOf(l).length && !g.some((x) => icdListOf(x).length)) R.noData("REF_GRADE_ZOLEDRONIC", "Thiếu mã ICD để xác định chỉ định"); else R.ok("REF_GRADE_ZOLEDRONIC"); }
      // Thuốc theo danh mục cơ sở + hạng bệnh viện.
      if (drugs.size && DRUG_GROUPS.has(l.group_code ?? "") && !drugs.has(code)) out.push(mk(l, "REF_DRUG_NOT_IN_CATALOG", "MEDIUM", `Mã thuốc ${l.item_code} không có trong danh mục thuốc của cơ sở (${drugs.size} mã).`));
      const d = drugs.get(code);
      const grades = (d?.attrs?.grades as Grade[] | undefined) ?? [];
      if (d && grade && grades.length && !grades.includes(grade)) out.push(mk(l, "REF_DRUG_WRONG_GRADE", "MEDIUM", `Thuốc chỉ dùng ở bệnh viện hạng ${grades.join(", ")}; cơ sở hạng ${grade}.`));
      const dMax = Number(d?.attrs?.max_per_case); if (d && dMax > 0 && (l.quantity ?? 0) > dMax) out.push(mk(l, "REF_VTYT_OVER_LIMIT", "MEDIUM", `Số lượng ${l.quantity} vượt định mức ${dMax}/ca của danh mục thuốc.`));
      // VTYT theo danh mục cơ sở.
      if (vtyts.size && VTYT_GROUPS.has(l.group_code ?? "") && !vtyts.has(code)) out.push(mk(l, "REF_VTYT_NOT_IN_CATALOG", "MEDIUM", `Mã VTYT ${l.item_code} không có trong danh mục VTYT của cơ sở (${vtyts.size} mã).`));
      const v = vtyts.get(code);
      if (v?.attrs?.pay_separately === false && tt24Applicability(l).applies === false) out.push(mk(l, "REF_VTYT_PAY_SEPARATELY", "MEDIUM", `VTYT ${l.item_code} ghi chú không thanh toán riêng trong danh mục của cơ sở (ghi chú này bị bãi bỏ từ 01/09/2025 theo TT 24/2025/TT-BYT Điều 2 khoản 2; chỉ áp dụng khi chưa thuộc TT 24: nội trú/ban ngày ra viện trước ngày này, ngoại trú có ngày thực hiện trước ngày này; Điều 3 khoản 2 chuyển tiếp).`));
      if (v?.attrs?.requires_procedure === true && !hasProcedure) out.push(mk(l, "REF_VTYT_NO_PROCEDURE", "MEDIUM", `VTYT ${l.item_code} ngoài cơ cấu giá phẫu thuật/thủ thuật nhưng ca không có phẫu thuật/thủ thuật.`));
      const vMax = Number(v?.attrs?.max_per_case); if (v && vMax > 0 && VTYT_GROUPS.has(l.group_code ?? "")) { const tot = vtytQty.get(code) ?? 0; if (tot > vMax && !vtytOverDone.has(code)) { vtytOverDone.add(code); out.push(mk(l, "REF_VTYT_OVER_LIMIT", "MEDIUM", `Tổng số lượng ${tot} (cộng các dòng cùng mã trong ca) vượt định mức ${vMax}/ca của danh mục VTYT.`, null)); } }
      // Gây tê tính kèm phẫu thuật chưa có giá gây tê.
      // Chỉ xét phẫu thuật cùng ngày (hoặc thiếu ngày). Danh sách và "không thanh toán riêng" là cấu hình theo giá tỉnh (chưa có văn bản gốc): không tính tiền, chỉ cần đối chiếu.
      if (noTe.size && /^gay te/.test(k) && g.some((x) => x !== l && noTe.has(lc(x.item_code)) && sameDayOrUnknown(l, x))) out.push(mk(l, "REF_PTTT_NO_ANESTHESIA_PRICE", "MEDIUM", `Ca có phẫu thuật nằm trong danh sách chưa có giá gây tê; cần đối chiếu việc thanh toán riêng "${l.item_name}" (không tính tiền: danh sách theo cấu hình giá của tỉnh, chưa xác định dòng gây tê thuộc phẫu thuật nào).`, null));
      // Phẫu thuật có mã GT (giá gây tê thấp hơn) nhưng đang thanh toán mã không GT khi ca có dịch vụ gây tê.
      // Gây tê cùng ngày và KHÔNG có gây mê cùng ngày (có cả hai: không xác định được hình thức vô cảm thực tế → không báo).
      if (gtTwin.size && gtTwin.has(code) && g.some((x) => x !== l && /^gay te/.test(norm(x)) && sameDayOrUnknown(l, x)) && !g.some((x) => x !== l && /^gay me/.test(norm(x)) && sameDayOrUnknown(l, x))) out.push(mk(l, "REF_PTTT_GT_PRICE_AVAILABLE", "MEDIUM", `Ca có dịch vụ gây tê nhưng "${l.item_name}" thanh toán theo mã ${l.item_code}; phẫu thuật này có mã gây tê ${l.item_code}_GT với giá thấp hơn. Đối chiếu phương pháp vô cảm.`, null));
      // Thuốc có điều kiện thanh toán theo hạng bệnh viện (TT 20/2022 Phụ lục I).
      if (grade && (DRUG_GROUPS.has(l.group_code ?? "") || !l.group_code)) {
        const r = DRUG_GRADE_RULES.find((x) => new RegExp(`(^|[^a-z])${x.key}`).test(k));
        if (r && !r.grades.includes(grade)) out.push(mk(l, "REF_DRUG_GRADE_CONDITION", "MEDIUM", `${l.item_name}: quỹ BHYT chỉ thanh toán tại bệnh viện hạng ${r.grades.join(", ")} (hoặc ${r.except}); cơ sở hạng ${grade}. Chưa kiểm được loại hình/chuyên khoa của cơ sở và khoa dùng thuốc nên CẦN ĐỐI CHIẾU, không tính tiền.`, null));
      }
      // Zoledronic theo hạng bệnh viện + chỉ định.
      if (grade && /zoledron/.test(k)) {
        const codes = icdListOf(l).length ? icdListOf(l) : [...new Set(g.flatMap(icdListOf))];
        // VBHN 15 STT 93 (ảnh trang gốc): di căn xương → BV hạng ĐB/I/II; loãng xương → chỉ BV Lão khoa TW và khoa cơ xương khớp BV hạng ĐB/I. Ca có CẢ hai nhóm mã không phân biệt được dòng thuốc dùng cho chỉ định nào → áp hạng rộng hơn (không báo sai hạng II khi có chỉ định di căn xương).
        const need: Grade[] | null = codes.some((c) => icdMatches(c, "C79.5") || icdMatches(c, "C90.0")) ? ["DB", "I", "II"] : codes.some((c) => icdMatches(c, "M80") || icdMatches(c, "M81")) ? ["DB", "I"] : null;
        if (need && !need.includes(grade)) out.push(mk(l, "REF_GRADE_ZOLEDRONIC", "MEDIUM", `Chỉ định ${codes.join(", ")} chỉ thanh toán ở bệnh viện hạng ${need.join(", ")}; cơ sở hạng ${grade}. Chưa kiểm được ngoại lệ Bệnh viện Lão khoa/khoa dùng thuốc nên CẦN ĐỐI CHIẾU, không tính tiền.`, null));
      }
    }
    // Albumin truyền cần albumin máu ≤ 2,5 g/dl; metformin cần eGFR.
    const labs = keyed.filter((x) => x.l.result_value !== null && x.l.result_value !== undefined && /^(dinh luong )?(albumin|creatinin)/.test(x.k) && (LAB_IMAGING_GROUPS.has(x.l.group_code ?? "") || !x.l.group_code));
    const albuminLab = labs.find((x) => /albumin/.test(x.k));
    for (const y of keyed) {
      if (/albumin/.test(y.k) && !/^(dinh luong|xet nghiem)/.test(y.k) && y.l.result_value == null) { if (!albuminLab) R.noData("REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "Ca không có kết quả albumin máu"); else R.ok("REF_LAB_ALBUMIN_ABOVE_THRESHOLD"); }
      if (/metformin/.test(y.k) && !/^(dinh luong|xet nghiem)/.test(y.k)) { const crx = labs.find((x) => /creatinin/.test(x.k)); const f0 = g.find((l) => (l.birth_date || l.age_years != null) && l.gender); if (!crx || !f0 || !(crx.l.order_date ?? crx.l.admit_date)) R.noData("REF_LAB_METFORMIN_LOW_EGFR", "Thiếu creatinin, tuổi hoặc giới để tính eGFR"); else R.ok("REF_LAB_METFORMIN_LOW_EGFR"); }
    }
    // VBHN 15 STT 463 (ảnh trang gốc): albumin thanh toán khi albumin máu ≤ 2,5 g/dl HOẶC sốc HOẶC hội chứng suy hô hấp tiến triển. Chỉ báo khi MỌI kết quả albumin máu của ca đều > 2,5 và ca không có mã sốc (R57) / ARDS (J80).
    const albuminVals = labs.filter((x) => /albumin/.test(x.k)).map((x) => albuminG_dl(x.l.result_value!));
    const shockOrArdsIcd = g.some((l) => icdListOf(l).some((c) => icdMatches(c, "R57") || icdMatches(c, "J80")));
    if (albuminLab) for (const x of keyed.filter((y) => /albumin/.test(y.k) && !/^(dinh luong|xet nghiem)/.test(y.k) && y.l !== albuminLab.l && y.l.result_value == null)) {
      const val = Math.min(...albuminVals);
      if (shockOrArdsIcd) continue;
      if (val > 2.5) out.push(mk(x.l, "REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "MEDIUM", `Albumin máu ${val.toFixed(2)} g/dl (> 2,5) nhưng có truyền albumin; chỉ hợp lý khi có sốc hoặc suy hô hấp tiến triển (VBHN 15 Phụ lục I STT 463). Chỉ cảnh báo đối chiếu, không tính tiền.`, null));
    }
    const cr = labs.find((x) => /creatinin/.test(x.k));
    if (cr) {
      const first = g.find((l) => (l.birth_date || l.age_years != null) && l.gender) ?? g[0];
      const ref0 = cr.l.order_date ?? cr.l.admit_date; const sex = normHeader(first.gender ?? "");
      if ((first.birth_date || first.age_years != null) && ref0 && (sex === "1" || sex === "nam" || sex === "2" || sex === "nu")) {
        const age = first.birth_date ? (Date.parse(`${ref0.slice(0, 10)}T00:00:00Z`) - Date.parse(`${first.birth_date.slice(0, 10)}T00:00:00Z`)) / (365.25 * 86_400_000) : first.age_years!;
        if (age >= 18) {
          const egfr = egfrCkdEpi2021(cr.l.result_value!, age, sex === "2" || sex === "nu");
          if (egfr < 60) for (const x of keyed.filter((y) => /metformin/.test(y.k) && !/^(dinh luong|xet nghiem)/.test(y.k))) out.push(mk(x.l, "REF_LAB_METFORMIN_LOW_EGFR", "HIGH", `eGFR ước tính ${egfr.toFixed(0)} ml/phút/1,73m² (creatinin ${cr.l.result_value}); metformin chống chỉ định khi suy thận. Chỉ cảnh báo chuyên môn, không tính tiền (VBHN 15 STT 795 không có điều kiện thanh toán).`, null));
        }
      }
    }
  }

  // Thiết bị / mã máy.
  if (!equip.size && !equipReq.length) { for (const l of lines) { if (l.device_code) for (const c of ["REF_EQUIP_UNKNOWN_DEVICE", "REF_EQUIP_INSPECTION_EXPIRED", "REF_EQUIP_OVER_CAPACITY"]) R.noRef(c, "Chưa nạp danh mục thiết bị"); else if (LAB_IMAGING_GROUPS.has(l.group_code ?? "")) R.noRef("REF_EQUIP_NO_DEVICE", "Chưa nạp danh sách dịch vụ bắt buộc mã máy"); } }
  if (equip.size || equipReq.length) {
    const perDay = new Map<string, { qty: number; last: ReviewLine }>();
    for (const l of lines) {
      if (!l.device_code) {
        if (!equipReq.length) { if (LAB_IMAGING_GROUPS.has(l.group_code ?? "")) R.noRef("REF_EQUIP_NO_DEVICE", "Chưa nạp danh sách dịch vụ bắt buộc mã máy"); }
        else if ((equipReqByKey.get(equipRequiredKey(l.item_code)) ?? []).length) { if (!l.order_date) R.noData("REF_EQUIP_NO_DEVICE", "Dịch vụ bắt buộc mã máy nhưng thiếu ngày"); else R.ok("REF_EQUIP_NO_DEVICE"); }
        // Chỉ cảnh báo thiếu mã máy khi có danh mục bắt buộc tương ứng; không suy diễn từ nhóm chi phí.
        const required = equipReq.length
          ? (equipReqByKey.get(equipRequiredKey(l.item_code)) ?? []).some((i) => equipRequiredActive(i, l.order_date ? l.order_date.slice(0, 10) : null))
          : false;
        if (required) out.push(mk(l, "REF_EQUIP_NO_DEVICE", "MEDIUM", `Dịch vụ "${l.item_name}" thuộc danh sách cấu hình bắt buộc gửi mã máy nhưng dữ liệu nhập chưa có mã máy; kiểm tra cột MA_MAY và hồ sơ thực tế. Lỗi dữ liệu, không tính tiền.`, null));
        continue;
      }
      if (!equip.size) { for (const c of ["REF_EQUIP_UNKNOWN_DEVICE", "REF_EQUIP_INSPECTION_EXPIRED", "REF_EQUIP_OVER_CAPACITY"]) R.noRef(c, "Chưa nạp danh mục thiết bị"); continue; }
      for (const dev of splitDevices(l.device_code)) {
        const all = equip.get(lc(dev)) ?? [];
        if (all.length && !l.order_date && all.some((i) => i.valid_from || i.valid_to)) { for (const c of ["REF_EQUIP_UNKNOWN_DEVICE", "REF_EQUIP_INSPECTION_EXPIRED", "REF_EQUIP_OVER_CAPACITY"]) R.noData(c, "Thiếu ngày thực hiện để xét hiệu lực thiết bị"); }
        else { R.ok("REF_EQUIP_UNKNOWN_DEVICE"); if (all.length) { R.ok("REF_EQUIP_INSPECTION_EXPIRED"); R.ok("REF_EQUIP_OVER_CAPACITY"); } }
        if (!all.length) { out.push(mk(l, "REF_EQUIP_UNKNOWN_DEVICE", "MEDIUM", `Mã máy ${dev} không có trong danh mục thiết bị của cơ sở. Lỗi dữ liệu, không tính tiền.`, null)); continue; }
        const day = l.order_date ? l.order_date.slice(0, 10) : null;
        const bounded = all.some((i) => i.valid_from || i.valid_to);
        // Danh mục có giới hạn hiệu lực mà dòng không có ngày thực hiện: không đánh giá được hiệu lực → không kết luận.
        if (!day && bounded) continue;
        const valid = all.filter((i) => i.attrs?.is_active !== false && equipRequiredActive(i, day));
        if (!valid.length) { out.push(mk(l, "REF_EQUIP_UNKNOWN_DEVICE", "MEDIUM", `Mã máy ${dev} có trong danh mục nhưng không còn hiệu lực/đã ngừng sử dụng tại ngày thực hiện ${day ?? "(không rõ)"}; kiểm tra hồ sơ thiết bị. Không tính tiền.`, null)); continue; }
        // Nhiều bản ghi cùng hiệu lực mâu thuẫn về hạn kiểm định/công suất: không chọn tùy tiện.
        const exps = new Set(valid.map((i) => String(i.attrs?.inspection_expiry ?? ""))); const maxs = new Set(valid.map((i) => String(i.attrs?.max_per_day ?? "")));
        if (exps.size > 1 || maxs.size > 1) continue;
        const e = valid[0];
        const exp = e.attrs?.inspection_expiry as string | undefined;
        if (exp && l.order_date && l.order_date.slice(0, 10) > exp) out.push(mk(l, "REF_EQUIP_INSPECTION_EXPIRED", "HIGH", `Máy ${dev} hết hạn kiểm định ${exp}, thực hiện ngày ${l.order_date}. BHXH trả lại Mẫu 06/DM để sửa (Hỏi đáp nghiệp vụ BHYT 2026 Câu 42); không tính tiền.`, null));
        const max = Number(e.attrs?.max_per_day);
        if (max > 0 && l.order_date) { const k = `${lc(dev)}|${l.order_date.slice(0, 10)}`; const c = perDay.get(k) ?? { qty: 0, last: l }; c.qty += qtyOf(l) ?? 0; c.last = l; perDay.set(k, c); }
      }
    }
    for (const [k, c] of perDay) {
      const e = (equip.get(k.split("|")[0]) ?? [])[0]; if (!e) continue; const max = Number(e.attrs?.max_per_day); if (!(c.qty > max)) continue;
      // Khoản 6 Điều 4d TT 35/2016 (sửa tại khoản 4 Điều 1 TT 39/2024): phần vượt vẫn thanh toán theo tỷ lệ giá; chỉ phần bị bỏ (tiền lương) mới là tiền rủi ro.
      const over = c.qty - max; const rate = overCapacityPaidRate(c.last); const unit = unitAmountOf(c.last);
      const amount = rate === null || unit === null ? null : Math.round(over * unit * (1 - rate));
      out.push(mk(c.last, "REF_EQUIP_OVER_CAPACITY", "MEDIUM", `Máy ${k.split("|")[0]} thực hiện ${c.qty} lượt ngày ${k.split("|")[1]}, vượt công suất ${max} lượt/ngày (${over} lượt vượt). ${rate === null ? "Loại dịch vụ không thuộc 5 nhóm CĐHA có tỷ lệ thanh toán phần vượt; không tính tiền." : `Phần vượt vẫn được thanh toán ${Math.round(rate * 100)}% giá (khoản 6 Điều 4d TT 35/2016 sửa bởi TT 39/2024); tiền ước tính là phần ${Math.round((1 - rate) * 100)}% bị bỏ.`} Văn bản tính số ca tối đa theo quý; ngưỡng ngày là cấu hình của cơ sở.`, amount));
    }
  }

  // Xuất nhập tồn phim theo tháng.
  const stocks = by("FILM_STOCK");
  for (const l of lines) if (/\bphim\b/.test(norm(l))) { if (!stocks.length) R.noRef("REF_FILM_OVER_STOCK", "Chưa nạp báo cáo xuất nhập tồn phim"); else if (!l.order_date) R.noData("REF_FILM_OVER_STOCK", "Dòng phim thiếu ngày"); else R.ok("REF_FILM_OVER_STOCK"); }
  if (stocks.length) {
    const billed = new Map<string, { qty: number; last: ReviewLine }>();
    for (const l of lines) {
      if (!l.order_date) continue; const k = norm(l);
      stocks.forEach((s, i) => { const m = s.period; if (m && l.order_date!.slice(0, 7) === m && s.name_key && s.name_key.split(" ").every((t) => k.includes(t))) { const key = `${i}`; const c = billed.get(key) ?? { qty: 0, last: l }; c.qty += qtyOf(l) ?? 0; c.last = l; billed.set(key, c); } });
    }
    for (const [i, c] of billed) { const s = stocks[Number(i)]; const used = Number(s.attrs?.used); if (c.qty > used) out.push(mk(c.last, "REF_FILM_OVER_STOCK", "HIGH", `Tháng ${s.period}: đề nghị thanh toán ${c.qty} "${s.name}" nhưng báo cáo xuất nhập tồn chỉ sử dụng ${used}.`, null)); }
  }

  // Nhân viên y tế: danh mục, chứng chỉ hết hạn, làm việc nơi khác.
  const others = by("STAFF_OTHER_SITE");
  const staffSeen = new Set<string>();
  for (const l of lines) for (const [role, code] of [["ordering", l.ordering_staff], ["performing", l.performing_staff]] as const) {
    if (!code?.trim()) continue;
    const key = `${l.case_ref.toLowerCase()}|${role}|${lc(code)}`; if (staffSeen.has(key)) continue; staffSeen.add(key);
    if (!ref.staff || ref.staff.size === 0) { R.noRef("REF_STAFF_UNKNOWN", "Chưa nạp danh mục nhân viên y tế"); R.noRef("REF_STAFF_LICENSE_EXPIRED", "Chưa nạp danh mục nhân viên y tế"); }
    else { R.ok("REF_STAFF_UNKNOWN"); if (ref.staff.known(code)) { if (ref.staff.licenseExpiry(code) === null) R.noData("REF_STAFF_LICENSE_EXPIRED", "Danh mục nhân viên chưa có hạn chứng chỉ"); else R.ok("REF_STAFF_LICENSE_EXPIRED"); } }
    if (!others.length) R.noRef("REF_STAFF_OTHER_SITE", "Chưa nạp danh mục nhân viên đăng ký nơi khác"); else if (!l.order_date) R.noData("REF_STAFF_OTHER_SITE", "Thiếu ngày thực hiện"); else R.ok("REF_STAFF_OTHER_SITE");
    if (ref.staff && ref.staff.size > 0) {
      if (!ref.staff.known(code)) out.push(mk(l, "REF_STAFF_UNKNOWN", "MEDIUM", `Mã ${role === "ordering" ? "người chỉ định" : "người thực hiện"} ${code} không có trong danh mục nhân viên y tế đã nạp. Đối chiếu Mẫu 02/DM đã gửi BHXH; không tính tiền.`, null));
      else { const exp = ref.staff.licenseExpiry(code); if (exp && l.order_date && l.order_date.slice(0, 10) > exp) out.push(mk(l, "REF_STAFF_LICENSE_EXPIRED", "HIGH", `Chứng chỉ hành nghề của ${code} hết hạn ${exp}, thực hiện ngày ${l.order_date}.`)); }
    }
    if (others.length && l.order_date) {
      const day = l.order_date.slice(0, 10); const c = lc(code).split("/")[0];
      const hit = others.find((o) => lc(o.code).split("/")[0] === c && o.valid_from && o.valid_from <= day && (!o.valid_to || o.valid_to >= day));
      if (hit) { R.noData("REF_STAFF_OTHER_SITE", "Chưa có lịch hành nghề thực tế tại cơ sở khác"); out.push({ ...mk(l, "REF_STAFF_OTHER_SITE", "LOW", `${code} có đăng ký tại ${hit.attrs?.facility ?? "cơ sở khác"} còn hiệu lực ngày ${day}; Điều 36 Luật KCB cho phép nhiều nơi nếu không trùng thời gian hành nghề. Chưa xác định trùng giờ thực tế.`), amount_at_risk: null }); }
    }
  }

  // Thẻ BHYT: giá trị thẻ theo ngày khám; một người nhiều thẻ trùng giai đoạn.
  const CARD_GRACE_DAYS = 15; const NGHI_DINH_188_ART50_FROM = "2025-07-01";
  const addDaysIso = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const cases = new Map<string, { patient: string; card: string; from: string; to: string; first: ReviewLine }>();
  for (const l of lines) {
    if (!l.card_no) { R.noData("REF_CARD_OUTSIDE_VALIDITY", "File không có mã thẻ BHYT"); R.noData("REF_CARD_MULTI_PER_PATIENT", "File không có mã thẻ BHYT"); continue; }
    if (!(l.admit_date ?? l.order_date) || (!l.card_from && !l.card_to)) R.noData("REF_CARD_OUTSIDE_VALIDITY", "Thiếu ngày khám hoặc giá trị thẻ"); else R.ok("REF_CARD_OUTSIDE_VALIDITY");
    if (!l.patient_code) R.noData("REF_CARD_MULTI_PER_PATIENT", "Thiếu mã người bệnh"); else R.ok("REF_CARD_MULTI_PER_PATIENT");
    const day = (l.admit_date ?? l.order_date)?.slice(0, 10);
    const cardTo = l.card_to?.slice(0, 10) ?? null;
    if (day && l.card_from && day < l.card_from) out.push(mk(l, "REF_CARD_OUTSIDE_VALIDITY", "HIGH", `Ngày khám ${day} ngoài giá trị thẻ ${l.card_no} (${l.card_from ?? "…"} – ${l.card_to ?? "…"}).`));
    else if (day && cardTo && day > cardTo) {
      // NĐ 188/2025/NĐ-CP Điều 50 khoản 4 (hiệu lực 01/7/2025): thẻ còn giá trị khi đến khám nhưng hết hạn khi ĐANG điều trị nội trú/ban ngày/ngoại trú → vẫn thanh toán đến khi ra viện, tối đa 15 ngày kể từ ngày thẻ hết hạn.
      const kind = visitKind(l.visit_type);
      const singleVisit = kind === "EXAM" || kind === "MEDICATION_ONLY" || kind === "CHRONIC_VISIT";
      if (l.admit_date || singleVisit) out.push(mk(l, "REF_CARD_OUTSIDE_VALIDITY", "HIGH", `Ngày khám ${day} ngoài giá trị thẻ ${l.card_no} (${l.card_from ?? "…"} – ${l.card_to ?? "…"}).`));
      else {
        const lim = addDaysIso(cardTo, CARD_GRACE_DAYS);
        if (day >= NGHI_DINH_188_ART50_FROM && day > lim) out.push(mk(l, "REF_CARD_OUTSIDE_VALIDITY", "HIGH", `Ngày ${day} vượt quá ${CARD_GRACE_DAYS} ngày sau khi thẻ ${l.card_no} hết hạn (${cardTo}) — NĐ 188/2025 Điều 50 khoản 4 chỉ thanh toán đến khi ra viện, tối đa ${CARD_GRACE_DAYS} ngày kể từ ngày thẻ hết hạn.`));
        else R.noData("REF_CARD_OUTSIDE_VALIDITY", "Không có ngày vào viện/loại KCB điều trị: thẻ hết hạn trong lúc có thể đang điều trị (NĐ 188/2025 Điều 50 khoản 4: còn được thanh toán tối đa 15 ngày)");
      }
    } else if (l.admit_date && cardTo && l.order_date) {
      const od = l.order_date.slice(0, 10); const lim = addDaysIso(cardTo, CARD_GRACE_DAYS);
      if (day! <= cardTo && od >= NGHI_DINH_188_ART50_FROM && od > lim && visitKind(l.visit_type) !== "EXAM") out.push(mk(l, "REF_CARD_OUTSIDE_VALIDITY", "HIGH", `Dịch vụ ngày ${od} vượt quá ${CARD_GRACE_DAYS} ngày sau khi thẻ ${l.card_no} hết hạn (${cardTo}); thẻ còn giá trị lúc vào viện ${day} nhưng NĐ 188/2025 Điều 50 khoản 4 chỉ thanh toán tối đa ${CARD_GRACE_DAYS} ngày kể từ ngày thẻ hết hạn.`));
    }
    if (!l.patient_code) continue;
    const ck = l.case_ref.toLowerCase(); const d = l.order_date?.slice(0, 10) ?? day ?? "";
    const c = cases.get(ck) ?? { patient: l.patient_code.toLowerCase(), card: l.card_no, from: d, to: d, first: l };
    if (d && (!c.from || d < c.from)) c.from = d; if (d && d > c.to) c.to = d; cases.set(ck, c);
  }
  const byPatient = new Map<string, { card: string; from: string; to: string; first: ReviewLine }[]>();
  for (const c of cases.values()) byPatient.set(c.patient, [...(byPatient.get(c.patient) ?? []), c]);
  for (const list of byPatient.values()) {
    list.sort((a, b) => a.from.localeCompare(b.from));
    for (let i = 1; i < list.length; i++) { const prev = list.slice(0, i).find((p) => p.card !== list[i].card && p.to >= list[i].from); if (prev) out.push(mk(list[i].first, "REF_CARD_MULTI_PER_PATIENT", "MEDIUM", `Cùng người bệnh ${list[i].first.patient_code} dùng thẻ ${list[i].card} (từ ${list[i].from}) trong khi thẻ ${prev.card} còn đợt đến ${prev.to}.`)); }
  }

  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}|${f.description.slice(0, 40)}`; if (!uniq.has(k)) uniq.set(k, f); }
  return [...uniq.values()];
}

/** Tham chiếu còn thiếu khiến một nhóm quy tắc không đánh giá được (để báo REFERENCE_MISSING thay vì im lặng coi là đạt). */
export type ReferenceGap = { rule_codes: string[]; reason: string };
/** Bỏ khỏi danh sách "thiếu danh mục tham chiếu" các quy tắc tổ chức đã tắt; nhóm không còn quy tắc nào đang bật thì bỏ hẳn. */
export function dropDisabledGaps(gaps: ReferenceGap[], settings: { rule_code: string; enabled: boolean }[] | null | undefined): ReferenceGap[] {
  const off = new Set((settings ?? []).filter((s) => s.enabled === false).map((s) => s.rule_code));
  if (!off.size) return gaps;
  return gaps.map((g) => ({ ...g, rule_codes: g.rule_codes.filter((c) => !off.has(c)) })).filter((g) => g.rule_codes.length > 0);
}

export function referenceGaps(lines: ReviewLine[], ref: ReferenceContext): ReferenceGap[] {
  const gaps: ReferenceGap[] = [];
  const by = (kind: string) => ref.items.filter((i) => i.kind === kind);
  const withDevice = lines.some((l) => !!l.device_code);
  if (!by("EQUIP_REQUIRED").some((i) => i.code)) gaps.push({ rule_codes: ["REF_EQUIP_NO_DEVICE"], reason: "Chưa nạp danh sách dịch vụ bắt buộc mã máy (EQUIP_REQUIRED): không đánh giá thiếu mã máy." });
  if (withDevice && !by("EQUIPMENT").some((i) => i.code)) gaps.push({ rule_codes: ["REF_EQUIP_UNKNOWN_DEVICE", "REF_EQUIP_INSPECTION_EXPIRED", "REF_EQUIP_OVER_CAPACITY"], reason: "File có mã máy nhưng chưa nạp danh mục thiết bị: không đối chiếu được mã máy, hạn kiểm định, công suất." });
  if (!by("HOSPITAL_PROFILE").some((i) => i.attrs?.grade)) gaps.push({ rule_codes: ["REF_DRUG_WRONG_GRADE", "REF_DRUG_GRADE_CONDITION", "REF_GRADE_ZOLEDRONIC"], reason: "Chưa khai báo hạng bệnh viện của cơ sở: không đánh giá điều kiện thanh toán theo hạng." });
  if (!by("DRUG_CATALOG").some((i) => i.code)) gaps.push({ rule_codes: ["REF_DRUG_NOT_IN_CATALOG"], reason: "Chưa nạp danh mục thuốc của cơ sở." });
  if (!by("VTYT_CATALOG").some((i) => i.code)) gaps.push({ rule_codes: ["REF_VTYT_NOT_IN_CATALOG", "REF_VTYT_PAY_SEPARATELY", "REF_VTYT_NO_PROCEDURE", "REF_VTYT_OVER_LIMIT"], reason: "Chưa nạp danh mục VTYT của cơ sở." });
  if (!by("FILM_STOCK").length) gaps.push({ rule_codes: ["REF_FILM_OVER_STOCK"], reason: "Chưa nạp báo cáo xuất nhập tồn phim." });
  if (!ref.staff || ref.staff.size === 0) gaps.push({ rule_codes: ["REF_STAFF_UNKNOWN", "REF_STAFF_LICENSE_EXPIRED"], reason: "Chưa nạp danh mục nhân viên y tế." });
  return gaps;
}
