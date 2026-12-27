import { isProcedureGroup } from "./bhyt-ma-nhom";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { normHeader } from "./technique-sources";
import { qtyKnown, qtyOf } from "./bhyt-excess";
import { icdMatches } from "./bhyt-review-engine";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import type { PairRule } from "./bhyt-dvkt-rules";

// Chuyên đề giám định BHYT Phụ lục 4 (phẫu thuật, thủ thuật) và Phụ lục 5 (chẩn đoán hình ảnh): nhận diện theo TÊN dịch vụ, không phụ thuộc mã nội bộ.
// Chỉ phần quy tắc có thể kiểm tra bằng tên + số lượng + ngày (cặp đồng thời, số lần/ngày, khoảng cách giữa các lần, tỷ lệ thanh toán).
// Các chuyên đề cần ICD chỉ định/chống chỉ định đi theo bảng quy tắc ICD (bhyt_review_rules), cần tuổi/giới/hồ sơ thì chưa làm ở đây.
// Là cảnh báo "cần đối chiếu hồ sơ", không tự kết luận xuất toán.
const re = (r: RegExp) => (k: string) => r.test(k);
const XQ = "x ?quang";
const viewPair = (id: string, site: string, label: string): PairRule => ({
  id: `XRAY_${id}_TWO_VIEWS`, label: `Chụp X-quang ${label} thẳng và nghiêng/chếch tính thành hai dịch vụ`,
  todo: `Quy về 01 dịch vụ chụp X-quang ${label} 2 tư thế; bỏ dòng tư thế thứ hai.`,
  a: (k) => new RegExp(`${XQ} ${site} thang`).test(k) && !/(nghieng|chech)/.test(k), b: (k) => new RegExp(`${XQ} ${site} (nghieng|chech)`).test(k) && !/thang/.test(k),
  drop: "b", basis: `Dịch vụ chụp X-quang ${label} thẳng, nghiêng hoặc chếch có giá cho quy trình chụp 2 tư thế (chuyên đề CĐHA)`,
});

export const PTTT_CDHA_PAIRS: PairRule[] = [
  { id: "SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM", label: "Cắt dây chằng vàng cùng cố định cột sống", todo: "Không thanh toán thêm cắt bỏ dây chằng vàng khi đã thanh toán phẫu thuật cố định cột sống cùng đợt.", a: re(/co dinh cot song|bat vit qua cuong/), b: re(/cat bo day chang vang/), drop: "b", basis: "Cắt bỏ dây chằng vàng là một bước trong quy trình cố định cột sống (chuyên đề PTTT)" },
  { id: "URETEROSCOPIC_LITHOTRIPSY_WITH_JJ", label: "Đặt sonde JJ cùng nội soi tán sỏi niệu quản", todo: "Không thanh toán thêm nội soi đặt sonde JJ khi đã tính nội soi tán sỏi niệu quản.", a: re(/noi soi tan soi nieu quan/), b: re(/dat (sonde|ong thong|ong) jj|sonde jj/), drop: "b", basis: "Quy trình nội soi tán sỏi niệu quản đã bao gồm đặt sonde JJ (chuyên đề PTTT)" },
  { id: "BONE_GRAFT_WITH_OSTEOSYNTHESIS", label: "Ghép xương cùng kết hợp xương", todo: "Cùng ngày y lệnh giữ dịch vụ giá cao, bỏ dịch vụ giá thấp.", a: re(/ket hop xuong/), b: re(/ghep xuong/), drop: "cheaper", basis: "DVKT nằm trong quy trình của DVKT khác (chuyên đề PTTT)" },
  { id: "VALVE_MITRAL_WITH_AORTIC", label: "Van hai lá cùng van động mạch chủ", todo: "Cùng ngày y lệnh giữ dịch vụ giá cao, bỏ dịch vụ giá thấp (xếp tương đương).", a: re(/(thay|tao hinh) van (hai la|2 la)/), b: re(/(thay|tao hinh) van dong mach chu/), drop: "cheaper", basis: "Thay/tạo hình van 2 lá làm đồng thời với van động mạch chủ (chuyên đề PTTT)" },
  { id: "VALVE_TRICUSPID_WITH_OTHER_CARDIAC", label: "Van ba lá cùng can thiệp khác trên tim", todo: "Cùng ngày y lệnh giữ dịch vụ giá cao, bỏ dịch vụ giá thấp (xếp tương đương).", a: re(/(thay|tao hinh) van (ba la|3 la)/), b: re(/(thay|tao hinh) van (hai la|2 la|dong mach chu|dong mach phoi)|bac cau/), drop: "cheaper", basis: "Thay/tạo hình van 3 lá làm đồng thời với can thiệp khác trên tim (chuyên đề PTTT)" },
  { id: "CABG_WITH_OTHER_CARDIAC", label: "Bắc cầu động mạch vành cùng thay/tạo hình van", todo: "Cùng ngày y lệnh giữ dịch vụ giá cao, bỏ dịch vụ giá thấp (xếp tương đương).", a: re(/bac cau (dong mach chu )?(dong mach )?vanh/), b: re(/(thay|tao hinh) van/), drop: "cheaper", basis: "Bắc cầu ĐMC–ĐMV làm đồng thời với can thiệp khác trên tim (chuyên đề PTTT)" },
  { id: "PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY", label: "Nối tụy ruột cùng cắt thân đuôi tụy", todo: "Không thanh toán thêm cắt thân đuôi tụy khi đã thanh toán phẫu thuật nối tụy ruột.", a: re(/noi tuy ruot/), b: re(/cat than duoi tuy/), drop: "b", basis: "Chuyên đề PTTT: thanh toán nối tụy ruột, không thanh toán thêm cắt thân đuôi tụy kèm theo" },
  { id: "ENTROPION_WITH_ANESTHESIA", label: "Đối chiếu gây mê riêng trong phẫu thuật quặm", todo: "Điều 4d khoản 11 TT 39/2024/TT-BYT cho phép thanh toán gây mê riêng trong phẫu thuật chuyên khoa Mắt khi thực hiện và đủ điều kiện. Đối chiếu hồ sơ gây mê, giá được duyệt; không mặc định giảm trừ.", a: re(/phau thuat quam/), b: re(/^gay me/), drop: "b", basis: "TT 39/2024/TT-BYT Điều 4d khoản 11 (ngoại lệ chuyên khoa Mắt)" },
  { id: "EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER", label: "Thận nhân tạo cấp cứu cùng đặt catheter tĩnh mạch trung tâm", todo: "Không thanh toán đặt catheter tĩnh mạch trung tâm khi đã thanh toán thận nhân tạo cấp cứu.", a: re(/(than nhan tao|loc mau).*cap cuu/), b: re(/dat catheter tinh mach trung tam/), drop: "b", basis: "Chuyên đề PTTT (CV 4262/BHXH-CSYT): bệnh nhân thận nhân tạo cấp cứu không thanh toán thêm đặt catheter tĩnh mạch" },
  { id: "BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY", label: "Bơm rửa phế quản cùng nội soi phế quản", todo: "Không thanh toán thêm nội soi phế quản khi đã thanh toán bơm rửa phế quản.", a: re(/bom rua phe quan/), b: re(/noi soi phe quan/), drop: "b", basis: "Chuyên đề PTTT: bơm rửa phế quản không thanh toán thêm nội soi phế quản" },
  { id: "PACEMAKER_PROGRAMMING_WITH_ECG", label: "Lập trình máy tạo nhịp cùng điện tim", todo: "Không thanh toán điện tâm đồ trong cùng thời điểm lập trình máy tạo nhịp.", a: re(/lap trinh may tao nhip/), b: re(/^(ghi )?dien (tim|tam do)/), drop: "b", basis: "Chuyên đề PTTT: không thanh toán thêm điện tâm đồ khi lập trình máy tạo nhịp" },
  { id: "BURN_SURGERY_WITH_BURN_DRESSING", label: "Phẫu thuật bỏng cùng thay băng bỏng", todo: "Không thanh toán thêm thay băng bỏng khi đã thanh toán phẫu thuật/thủ thuật bỏng cùng ngày.", a: re(/(cam mau|that mach).*bong|ghep vat lieu thay the da|rach hoai tu bong/), b: re(/thay bang bong/), drop: "b", basis: "Chuyên đề PTTT: không thanh toán thêm thay băng bỏng" },
  { id: "PFT_WITH_BRONCHODILATOR_TEST", label: "Đo chức năng hô hấp cùng test giãn phế quản", todo: "Không thanh toán đo chức năng hô hấp khi làm cùng test giãn phế quản.", a: re(/test gian phe quan/), b: re(/do chuc nang ho hap/), drop: "b", basis: "Quy trình test giãn phế quản đã bao gồm đo chức năng hô hấp (chuyên đề CĐHA)" },
  viewPair("CHEST", "nguc", "ngực"), viewPair("KNEE", "khop goi", "khớp gối"), viewPair("SHOULDER", "khop vai", "khớp vai"),
];

type Interval = { id: string; label: string; days: number; test: (k: string, l: ReviewLine) => boolean; basis: string; /** Chỉ báo khi khoảng cách ≥ mốc này (khoảng ngắn hơn đã có quy tắc khác bắt, tránh hai cảnh báo trùng). */ minGap?: number; risk?: FindingDraft["risk_level"] };
const icd3 = (l: ReviewLine) => (l.icd ?? "").trim().toUpperCase().slice(0, 3);
const chronic = (l: ReviewLine) => { const c = icd3(l); return (c >= "E10" && c <= "E14") || (c >= "I10" && c <= "I15"); };
const icdAll = (l: ReviewLine) => (l.icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
const icdHas = (l: ReviewLine, pats: string[]) => icdAll(l).some((c) => pats.some((p) => icdMatches(c, p)));
/** ĐTĐ típ 2 (E11) — QĐ 4031/QĐ-BYT ngày 25/12/2026, Bảng 2.1 (trang 18–19). */
const dm2 = (l: ReviewLine) => icdHas(l, ["E11"]);
const QD4031_T21 = "QĐ 4031/QĐ-BYT ngày 25/12/2026 (Hướng dẫn chẩn đoán và điều trị ĐTĐ típ 2), Bảng 2.1";
const GUIDELINE_NOTE = "tài liệu chuyên môn, không phải điều kiện thanh toán BHYT; chỉ cảnh báo đối chiếu, không tính tiền";
// Khoảng cách tối thiểu giữa hai lần làm cùng một dịch vụ cho cùng người bệnh (nối bằng mã người bệnh qua các đợt).
const INTERVALS: Interval[] = [
  { id: "ULTRASOUND_ABDOMEN_90D", label: "Siêu âm ổ bụng làm lại dưới 90 ngày", days: 90, test: (k) => /^sieu am o bung( tong quat)?$/.test(k), basis: "Định mức thanh toán siêu âm ổ bụng: 3 tháng (chuyên đề CĐHA)" },
  { id: "ECG_90D_CHRONIC", label: "Điện tim ở người bệnh ĐTĐ/THA làm lại dưới 90 ngày", days: 90, test: (k, l) => /^(ghi )?dien (tim|tam do)/.test(k) && chronic(l), basis: `Định mức thanh toán điện tim: 3 tháng; người bệnh ngoại trú ĐTĐ, THA (chuyên đề CĐHA). Với ĐTĐ típ 2: ${QD4031_T21} trang 18 ghi điện tim 3–6 tháng/lần hoặc khi cần` },
  { id: "DEXA_2Y", label: "Đo mật độ xương DEXA làm lại dưới 2 năm", days: 730, test: (k) => /(do mat do xuong|dexa|dxa)/.test(k), basis: "Đo khối lượng xương (DXA) mỗi 2 năm để theo dõi điều trị (chuyên đề CĐHA)" },
  // QĐ 4031/QĐ-BYT (25/12/2026) Bảng 2.1: tần suất thăm dò ở người bệnh ĐTĐ típ 2 theo dõi định kỳ. Loại trừ ca có bệnh của cơ quan được thăm dò (chỉ định riêng).
  { id: "DM_ULTRASOUND_ABDOMEN_180D", label: "Siêu âm ổ bụng ở người bệnh ĐTĐ típ 2 làm lại sau 90 nhưng dưới 180 ngày", days: 180, minGap: 90, risk: "LOW", test: (k, l) => /^sieu am o bung( tong quat)?$/.test(k) && dm2(l) && !icdHas(l, ["K", "N", "C", "O", "R10", "R18", "R19", "I85", "A0", "D37", "D13", "Q4"]), basis: `${QD4031_T21} trang 19: siêu âm ổ bụng 6 tháng/lần hoặc khi cần (khoảng dưới 90 ngày do quy tắc siêu âm ổ bụng 90 ngày bắt); ${GUIDELINE_NOTE}` },
  { id: "DM_CHEST_XRAY_365D", label: "X-quang ngực ở người bệnh ĐTĐ típ 2 làm lại dưới 1 năm", days: 365, risk: "LOW", test: (k, l) => new RegExp(`^chup ${XQ} (tim phoi|nguc)`).test(k) && dm2(l) && !icdHas(l, ["J", "A15~A19", "B90", "I", "C", "D38", "S2", "T", "R0", "U07", "U09"]), basis: `${QD4031_T21} trang 18: X-quang ngực 1 năm/lần hoặc khi cần; ${GUIDELINE_NOTE}` },
  { id: "DM_ECHO_DOPPLER_365D", label: "Siêu âm tim, Doppler mạch ở người bệnh ĐTĐ típ 2 làm lại dưới 1 năm", days: 365, risk: "LOW", test: (k, l) => /^sieu am (doppler )?(tim|mach|dong mach|tinh mach)|^doppler (tim|mach|dong mach|tinh mach)/.test(k) && !/thai/.test(k) && dm2(l) && !icdHas(l, ["I11~I99", "Q2", "R00~R01", "R06", "R07", "E11.5", "L97", "R60"]), basis: `${QD4031_T21} trang 19: siêu âm tim, Doppler mạch 1 năm/1 lần, tùy tình trạng người bệnh, làm khi cần; ${GUIDELINE_NOTE}` },
  { id: "DM_FUNDUS_365D", label: "Chụp/soi đáy mắt ở người bệnh ĐTĐ típ 2 không có bệnh mắt làm lại dưới 1 năm", days: 365, risk: "LOW", test: (k, l) => /(chup|soi|kham).*(day mat|vong mac)/.test(k) && !/(oct|cat lop|mach huynh quang|laser)/.test(k) && dm2(l) && !icdHas(l, ["H", "E11.3"]), basis: `${QD4031_T21} trang 19: khám đáy mắt (có hoặc không kèm chụp đáy mắt) 1–2 năm/lần; các khám nghiệm chẩn đoán hình ảnh Nhãn khoa theo chỉ định bác sĩ chuyên khoa (ca có mã bệnh mắt hoặc E11.3 không xét); ${GUIDELINE_NOTE}` },
  { id: "PET_CT_1Y", label: "PET/CT làm lại dưới 1 năm", days: 365, test: (k) => /pet ?ct|pet scan/.test(k), basis: "PET/CT tối đa 01 lần/năm, trừ chỉ định theo dõi ung thư có quy định riêng (chuyên đề CĐHA)" },
];

/** Dòng có thể thuộc quy tắc CDHA_INTERVAL_* (cận trên, bỏ qua ICD của dòng): dùng để phân vùng theo người bệnh khi file nhiều lô. */
export const cdhaIntervalMayApply = (l: ReviewLine): boolean => { const k = norm(l); return !!k && INTERVALS.some((i) => i.test(k, l) || i.test(k, { ...l, icd: "E11" })); };

export const PTTT_CDHA_RULE_CODES: Record<string, string> = {
  PTTT_MULTI_PROCEDURE_RATIO: "Đối chiếu tỷ lệ thanh toán nhiều phẫu thuật/thủ thuật cùng ngày",
  PTTT_ENDODONTIC_NO_XRAY: "Điều trị tủy răng không có phim X-quang răng",
  CDHA_US_AFTER_DELIVERY: "Siêu âm tử cung phần phụ/ổ bụng sau ngày đẻ",
  CDHA_CT64_MULTI_PER_DAY: "Chụp CT 64–128 dãy nhiều lần trong ngày y lệnh",
  CDHA_CT_CONTRAST_WITHOUT_DRUG: "Chụp CT có thuốc cản quang nhưng không tính tiền thuốc cản quang",
  DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE: "Truyền hóa chất tĩnh mạch ở người bệnh nội trú áp mã giá ngoại trú",
  ...Object.fromEntries(INTERVALS.map((i) => [`CDHA_INTERVAL_${i.id}`, i.label])),
};
export const PTTT_CDHA_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  PTTT_MULTI_PROCEDURE_RATIO: { title: PTTT_CDHA_RULE_CODES.PTTT_MULTI_PROCEDURE_RATIO, todo: "Điều 4d khoản 2 TT 39/2024: xác định cùng lần phẫu thuật, kỹ thuật phát sinh ngoài quy trình, cùng kíp hay thay kíp trước khi áp tỷ lệ 50% hoặc 80%. Cùng ngày không chứng minh cùng lần mổ; không tự giảm trừ." },
  PTTT_ENDODONTIC_NO_XRAY: { title: PTTT_CDHA_RULE_CODES.PTTT_ENDODONTIC_NO_XRAY, todo: "Điều trị tủy răng phải có X-quang xác định hệ thống ống tủy; nếu không có phim thì điều chỉnh về giá hàn răng sâu ngà." },
  CDHA_US_AFTER_DELIVERY: { title: PTTT_CDHA_RULE_CODES.CDHA_US_AFTER_DELIVERY, todo: "Siêu âm sau đẻ chỉ hợp lý khi có chỉ định riêng (băng huyết, nghi sót nhau...); không dùng tràn lan sau đẻ/mổ lấy thai." },
  CDHA_CT64_MULTI_PER_DAY: { title: PTTT_CDHA_RULE_CODES.CDHA_CT64_MULTI_PER_DAY, todo: "Chụp từ hai vị trí trở lên trong ngày thanh toán tối đa bằng giá chụp cắt lớp vi tính toàn thân; điều chỉnh về một dịch vụ." },
  DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE: { title: PTTT_CDHA_RULE_CODES.DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE, todo: "TT 22/2023/TT-BYT (17/11/2023), PL3: DVKT truyền hóa chất tĩnh mạch STT 1181 áp dụng cho người bệnh ngoại trú và có giá cao hơn STT 1182 của người bệnh nội trú. Mã 03.2793.1169 / 12.0368.1169 là mã giá ngoại trú (nguồn: bảng chuyên đề DV.AG.0003). Chỉ cảnh báo khi dòng thuộc ca nội trú (MA_LOAI_KCB = 3); số tiền chênh = giá ngoại trú − giá nội trú cần bảng giá, nên để trống." },
  CDHA_CT_CONTRAST_WITHOUT_DRUG: { title: PTTT_CDHA_RULE_CODES.CDHA_CT_CONTRAST_WITHOUT_DRUG, todo: "Theo TT 15/2018, chụp CT có thuốc cản quang thì tiền thuốc cản quang thanh toán riêng; không có thuốc cản quang thì điều chỉnh về giá chụp CT không thuốc." },
  ...Object.fromEntries(INTERVALS.map((i) => [`CDHA_INTERVAL_${i.id}`, { title: i.label, todo: `${i.basis}. Rà chỉ định thực tế của lần làm lại; nếu không có chỉ định đặc biệt thì giảm trừ.` }])),
};

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
/** Cùng cách nhận dạng HD/HDF như quy tắc lọc máu (bhyt-notice-rules: isHd/isHdf). */
const PERIODIC_DIALYSIS = /than nhan tao|hemodiafiltration|\bhdf\b|tham tach sieu loc/;
/** Kỹ thuật không tính như một lần phẫu thuật/thủ thuật khi xét tỷ lệ nhiều PTTT cùng ngày (nhận theo tên khi mã không theo chương TT 23). */
const NOT_OPERATION = /(thong khi nhan tao|tho may|dien cham|hao cham|thuy cham|cuu ngai|xoa bop bam huyet|cay chi|dien xung|tap van dong|van dong tri lieu|keo gian cot song|hong ngoai|sieu am dieu tri|parafin|tu truong|song ngan|laser cong suat thap)/;
import { lineAmount as amountOf } from "./bhyt-excess";
const dayNum = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const CONTRAST_DRUG = /(thuoc can quang|iohexol|iopamidol|iodixanol|iopromide|ioversol|iomeprol|ultravist|omnipaque|visipaque|optiray|iopamiro|xenetix|telebrix|gadolinium|dotarem|magnevist|gadovist)/;
const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null = amountOf(l)): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amount, description,
});

export function runPtttCdhaChecks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(PTTT_CDHA_RULE_CODES), ...INTERVALS.map((i) => `CDHA_INTERVAL_${i.id}`));
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
  // Chỉ kiểm "có tính tiền thuốc cản quang" khi file thực sự có dòng thuốc cản quang ở đâu đó (nếu file không kèm thuốc thì không kết luận được).
  // DV.AG.0003 (TT 22/2023/TT-BYT, PL3 STT 1181/1182): mã giá ngoại trú của truyền hóa chất TM không được dùng cho người bệnh nội trú.
  const CHEMO_OUTPATIENT_CODES = new Set(["03.2793.1169", "12.0368.1169"]);
  for (const l of lines) {
    if (!CHEMO_OUTPATIENT_CODES.has(l.item_code.trim())) continue;
    const vt = (l.visit_type ?? "").trim();
    if (!/^\d+$/.test(vt)) { R.noData("DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE", "Dòng truyền hóa chất thiếu hoặc sai loại KCB (MA_LOAI_KCB), không biết nội/ngoại trú"); continue; }
    R.ok("DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE");
    if (Number(vt) === 3) out.push(mk(l, "DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE", "MEDIUM", `Mã ${l.item_code} (giá truyền hóa chất ngoại trú, TT 22/2023 PL3 STT 1181) ở ca nội trú (loại KCB 3); nội trú áp giá STT 1182. Cần đối chiếu mã giá đã áp; chênh lệch giá chưa tính vì thiếu bảng giá.`, null));
  }
  const fileHasContrastDrug = lines.some((l) => CONTRAST_DRUG.test(norm(l)) && !/^chup/.test(norm(l)));

  for (const g of byCase.values()) {
    const keyed = g.map((l) => ({ l, k: norm(l) })).filter((x) => x.k);
    // Nhiều phẫu thuật/thủ thuật cùng ngày: dịch vụ giá cao nhất 100%, các dịch vụ sau phải giảm tỷ lệ.
    // Lọc máu chu kỳ (thận nhân tạo / HDF) là buổi điều trị định kỳ, không phải phẫu thuật/thủ thuật cùng lần mổ: không xét tỷ lệ nhiều PTTT
    // (trùng buổi HD với HDF cùng ngày đã có quy tắc HD_WITH_HDF_SAME_DAY).
    // Không xét: phục hồi chức năng (chương 17 TT 23, đã có quy tắc trần kỹ thuật/ngày riêng), y học cổ truyền (chương 08: châm, xoa bóp bấm huyệt...),
    // thở máy/thông khí nhân tạo (tính theo giờ, không phải một lần mổ). Theo lựa chọn của người dùng ngày 24/12/2026 sau khi tự kiểm trên dữ liệu thử.
    const notSameOperation = (x: { l: ReviewLine; k: string }) => /^(17|08)\./.test(x.l.item_code.trim()) || NOT_OPERATION.test(x.k);
    const isPttt = (x: { l: ReviewLine; k: string }) => (isProcedureGroup(x.l.group_code) || /^phau thuat/.test(x.k)) && !PERIODIC_DIALYSIS.test(x.k) && !notSameOperation(x);
    const procs = keyed.filter((x) => x.l.pay_ratio !== null && x.l.pay_ratio !== undefined && isPttt(x));
    for (const x of keyed.filter(isPttt)) { if (x.l.pay_ratio === null || x.l.pay_ratio === undefined) R.noData("PTTT_MULTI_PROCEDURE_RATIO", "Dòng phẫu thuật/thủ thuật thiếu tỷ lệ thanh toán"); else if (!x.l.order_date) R.noData("PTTT_MULTI_PROCEDURE_RATIO", "Dòng phẫu thuật/thủ thuật thiếu ngày"); else R.ok("PTTT_MULTI_PROCEDURE_RATIO"); }
    const perDay = new Map<string, typeof procs>();
    for (const p of procs.filter((x) => x.l.order_date)) perDay.set(p.l.order_date ?? "", [...(perDay.get(p.l.order_date ?? "") ?? []), p]);
    for (const [day, ps] of perDay) {
      if (ps.length < 2) continue;
      const sorted = [...ps].sort((a, b) => (amountOf(b.l) ?? 0) - (amountOf(a.l) ?? 0));
      R.noData("PTTT_MULTI_PROCEDURE_RATIO", "Chưa xác định cùng lần phẫu thuật, quy trình và kíp thực hiện");
      for (const p of sorted.slice(1)) if ((p.l.pay_ratio ?? 0) >= 100) out.push(mk(p.l, "PTTT_MULTI_PROCEDURE_RATIO", "LOW", `Có ${ps.length} phẫu thuật/thủ thuật ngày ${day}; cần đối chiếu cùng lần mổ, kỹ thuật phát sinh, kíp thực hiện và tỷ lệ thanh toán theo Điều 4d khoản 2 TT 39/2024. Chưa đủ căn cứ xác định tiền giảm trừ.`, null));
    }
    // Điều trị tủy răng phải có phim X-quang răng.
    const hasDentalXray = keyed.some((x) => new RegExp(`${XQ}.*(rang|can chop|toan canh|ham chech)|chup phim (rang|can chop)`).test(x.k));
    for (const y of keyed) if (/^dieu tri tuy rang/.test(y.k)) R.ok("PTTT_ENDODONTIC_NO_XRAY");
    if (!hasDentalXray) for (const x of keyed.filter((y) => /^dieu tri tuy rang/.test(y.k))) out.push(mk(x.l, "PTTT_ENDODONTIC_NO_XRAY", "MEDIUM", `"${x.l.item_name}" nhưng trong ca không có dịch vụ chụp X-quang răng.`));
    // Siêu âm sau đẻ.
    const deliveries = keyed.filter((x) => /(do de|lay thai|phau thuat de|mo de)/.test(x.k) && !/sieu am/.test(x.k));
    if (deliveries.length) for (const y of keyed) if (/^sieu am (tu cung|o bung)/.test(y.k)) R.ok("CDHA_US_AFTER_DELIVERY");
    if (deliveries.length) {
      const first = deliveries.map((d) => d.l.order_date ?? "").filter(Boolean).sort()[0] ?? "";
      for (const x of keyed.filter((y) => /^sieu am (tu cung|o bung)/.test(y.k) && (!first || !y.l.order_date || y.l.order_date >= first)))
        out.push(mk(x.l, "CDHA_US_AFTER_DELIVERY", "LOW", `"${x.l.item_name}" ${x.l.order_date ? `ngày ${x.l.order_date}` : ""} trong ca có đỡ đẻ/mổ lấy thai${first ? ` (${first})` : ""}; cần chỉ định riêng sau đẻ.`));
    }
    // CT 64–128 dãy nhiều lần trong ngày.
    const ct = keyed.filter((x) => /chup (cat lop vi tinh|ct|clvt).*(64|128)/.test(x.k) && !/toan than/.test(x.k));
    for (const c of ct) { if (!c.l.order_date) R.noData("CDHA_CT64_MULTI_PER_DAY", "Dòng CT thiếu ngày"); else if (qtyOf(c.l) === null) R.noData("CDHA_CT64_MULTI_PER_DAY", "Thiếu số lượng"); else R.ok("CDHA_CT64_MULTI_PER_DAY"); }
    const ctDay = new Map<string, typeof ct>();
    for (const c of ct.filter((x) => x.l.order_date && qtyOf(x.l) !== null)) ctDay.set(c.l.order_date ?? "", [...(ctDay.get(c.l.order_date ?? "") ?? []), c]);
    for (const [day, cs] of ctDay) {
      const qty = qtyKnown(cs.map((c) => c.l)).sum;
      if (qty > 1 + 1e-9) { const sorted = [...cs].sort((a, b) => (amountOf(b.l) ?? 0) - (amountOf(a.l) ?? 0)); out.push(mk(sorted[1]?.l ?? sorted[0].l, "CDHA_CT64_MULTI_PER_DAY", "MEDIUM", `Chụp CT 64–128 dãy ${qty} lần${day ? ` trong ngày ${day}` : ""}; từ hai vị trí trở lên chỉ thanh toán tối đa bằng giá chụp CT toàn thân.`, null)); }
    }
    // CT có thuốc cản quang mà ca không tính thuốc cản quang.
    for (const y of keyed) if (/^chup (cat lop vi tinh|ct|clvt)/.test(y.k) && /(co|tiem) (tiem )?thuoc can quang/.test(y.k) && !/khong/.test(y.k)) { if (!fileHasContrastDrug) R.noData("CDHA_CT_CONTRAST_WITHOUT_DRUG", "File không có dòng thuốc cản quang nên không đối chiếu được"); else R.ok("CDHA_CT_CONTRAST_WITHOUT_DRUG"); }
    if (fileHasContrastDrug && !keyed.some((x) => CONTRAST_DRUG.test(x.k) && !/^chup/.test(x.k)))
      for (const x of keyed.filter((y) => /^chup (cat lop vi tinh|ct|clvt)/.test(y.k) && /(co|tiem) (tiem )?thuoc can quang/.test(y.k) && !/khong/.test(y.k))) out.push(mk(x.l, "CDHA_CT_CONTRAST_WITHOUT_DRUG", "MEDIUM", `"${x.l.item_name}" nhưng trong ca không có dòng thuốc cản quang.`));
  }

  // Khoảng cách giữa các lần làm theo mã người bệnh (qua các đợt khác nhau).
  for (const iv of INTERVALS) {
    const byPatient = new Map<string, ReviewLine[]>();
    for (const l of lines) if (iv.test(norm(l), l)) { if (!l.patient_code || !l.order_date) R.noData(`CDHA_INTERVAL_${iv.id}`, "Thiếu mã người bệnh hoặc ngày y lệnh"); else R.ok(`CDHA_INTERVAL_${iv.id}`); }
    for (const l of lines) if (l.patient_code && l.order_date && iv.test(norm(l), l)) byPatient.set(l.patient_code.toLowerCase(), [...(byPatient.get(l.patient_code.toLowerCase()) ?? []), l]);
    for (const group of byPatient.values()) {
      group.sort((a, b) => a.order_date!.localeCompare(b.order_date!));
      let last: ReviewLine | null = null;
      for (const l of group) {
        if (last && last.case_ref.toLowerCase() !== l.case_ref.toLowerCase()) {
          const gap = dayNum(l.order_date!) - dayNum(last.order_date!);
          if (gap > 0 && gap < iv.days && gap >= (iv.minGap ?? 0)) out.push(mk(l, `CDHA_INTERVAL_${iv.id}`, iv.risk ?? "MEDIUM", `${iv.label}: lần này cách lần trước (${last.order_date}, ca ${last.case_ref}) ${gap} ngày, ngắn hơn ${iv.days} ngày. Cơ sở: ${iv.basis}.`));
        }
        if (!last || last.case_ref.toLowerCase() !== l.case_ref.toLowerCase()) last = l;
      }
    }
  }

  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}`; if (!uniq.has(k)) uniq.set(k, f); }
  // Căn cứ của các quy tắc này là chuyên đề/định mức chưa đối chiếu được văn bản gốc (hoặc có ngoại lệ chưa kiểm được): chỉ cảnh báo, không xác định tiền.
  return [...uniq.values()].map((f) => (NO_MONEY_RULES.test(f.rule_code) ? { ...f, amount_at_risk: null } : f));
}
const NO_MONEY_RULES = /^(PTTT_ENDODONTIC_NO_XRAY|CDHA_US_AFTER_DELIVERY|CDHA_CT_CONTRAST_WITHOUT_DRUG|CDHA_INTERVAL_.+)$/;
