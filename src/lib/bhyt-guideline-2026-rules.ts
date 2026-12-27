import { icdMatches } from "./bhyt-review-engine";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { isBedGroup, isDrugGroup, isSurgeryGroup } from "./bhyt-ma-nhom";
import { OUTPATIENT_PRESCRIBING_KINDS, visitKind } from "./bhyt-data-quality";
import { qtyOf } from "./bhyt-excess";
import { normHeader } from "./technique-sources";

/**
 * Quy tắc theo tài liệu chuyên môn Bộ Y tế ban hành tháng 12/2026 (chỉ phần kiểm được bằng dữ liệu XML/HIS):
 * - QĐ 4031/QĐ-BYT ngày 25/12/2026 "Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2" (thay QĐ 5481/QĐ-BYT ngày 30/12/2020).
 * - QĐ 3848/QĐ-BYT ngày 08/12/2026 "Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue".
 * Tài liệu chuyên môn KHÔNG phải điều kiện thanh toán BHYT: mọi phát hiện ở đây chỉ là cảnh báo cần đối chiếu hồ sơ, không tính tiền (amount_at_risk = null).
 * Trang ghi theo số trang in trên tài liệu (đã đọc bản PDF gốc ngày 27/12/2026).
 */
export const QD4031 = "QĐ 4031/QĐ-BYT ngày 25/12/2026 (Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2)";
export const QD3848 = "QĐ 3848/QĐ-BYT ngày 08/12/2026 (Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue)";
export const QD4035 = "QĐ 4035/QĐ-BYT ngày 25/12/2026 (Hướng dẫn chẩn đoán và điều trị bệnh theo YHCT, kết hợp YHCT với YHHĐ, tập IV)";
const NOT_PAYMENT = "Tài liệu chuyên môn, không phải điều kiện thanh toán BHYT: chỉ cảnh báo đối chiếu hồ sơ, không tính tiền.";

export const GUIDELINE_2026_RULE_CODES: Record<string, string> = {
  DM_FRUCTOSAMINE_WITH_HBA1C: "Fructosamin cùng lần khám có HbA1c ở người bệnh ĐTĐ típ 2",
  DM_INSULIN_WITH_C_PEPTIDE: "Định lượng insulin và C-peptide cùng lần ở người bệnh ĐTĐ típ 2",
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: "Glucose máu mao mạch nội trú ở người bệnh ĐTĐ típ 2 vượt số lần/ngày theo Bảng 11.1",
  DM_ACEI_WITH_ARB: "Phối hợp thuốc ức chế men chuyển với ức chế thụ thể ở người bệnh ĐTĐ típ 2",
  DENGUE_NSAID: "Thuốc NSAID (aspirin, ibuprofen, diclofenac…) ở người bệnh sốt xuất huyết Dengue",
  DENGUE_CORTICOID_UNCOMPLICATED: "Corticoid toàn thân ở sốt xuất huyết Dengue chưa có biến chứng",
  DENGUE_ADMISSION_NO_CRITERIA: "Nhập viện sốt xuất huyết Dengue không dấu hiệu cảnh báo, dữ liệu không thấy tiêu chí nhập viện",
  DM_STATIN_WITH_FIBRATE: "Statin phối hợp fibrat, niacin hoặc omega-3 ở người bệnh ĐTĐ típ 2 không thấy tăng triglycerid",
  DM_REFILL_BEFORE_SUPPLY_END: "Người bệnh ĐTĐ típ 2 được cấp lại cùng thuốc khi thuốc lần trước còn trên 7 ngày",
  DENGUE_NS1_LATE: "Xét nghiệm NS1 Dengue từ ngày thứ 8 của bệnh trở đi (tính từ ngày vào viện)",
  DENGUE_PARACETAMOL_OVER_4G: "Paracetamol vượt 60 mg/kg/ngày hoặc trên 4 g/ngày ở người lớn sốt xuất huyết Dengue",
  DM_GESTATIONAL_ADMISSION_NO_CRITERIA: "Nhập viện ĐTĐ thai kỳ không thấy tiêu chí nhập viện trong dữ liệu (glucose, HbA1c, insulin, bất thường thai)",
  DENGUE_IV_FLUID_NO_WARNING: "Truyền dịch ở sốt xuất huyết Dengue không dấu hiệu cảnh báo, không thấy mã mất nước hay nôn",
  TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR: "Tiêm corticoid tại chỗ ngón tay lò xo quá ba đợt trong 12 tháng",
  TRIGGER_FINGER_STEROID_CONTRA: "Tiêm corticoid tại chỗ ngón tay lò xo khi có nhiễm khuẩn tại chỗ hoặc đang dùng thuốc chống đông",
};

export const GUIDELINE_2026_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  DM_FRUCTOSAMINE_WITH_HBA1C: { title: GUIDELINE_2026_RULE_CODES.DM_FRUCTOSAMINE_WITH_HBA1C, todo: `${QD4031}, Bảng 2.1 (trang 18): Fructosamin máu làm "mỗi lần khám, trừ lần khám có làm HbA1c". Đối chiếu lý do làm cả hai (vd thiếu máu, bệnh hemoglobin làm HbA1c sai lệch). ${NOT_PAYMENT}` },
  DM_INSULIN_WITH_C_PEPTIDE: { title: GUIDELINE_2026_RULE_CODES.DM_INSULIN_WITH_C_PEPTIDE, todo: `${QD4031}, Bảng 2.1 (trang 18): "Làm C-peptide hoặc insulin". Đối chiếu lý do làm cả hai cùng lần (vd nghi u tiết insulin, hạ glucose máu không rõ nguyên nhân). ${NOT_PAYMENT}` },
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: { title: GUIDELINE_2026_RULE_CODES.DM_CAPILLARY_GLUCOSE_OVER_DAILY, todo: `${QD4031}, Phần 11 Bảng 11.1 (trang 82), khoa thường (không phải hồi sức tích cực): ĐTĐ típ 2 không dùng thuốc 1–2 lần/ngày; dùng thuốc uống 2 lần/ngày; tiêm 2 mũi insulin hỗn hợp 3 lần/ngày; tiêm 3–4 mũi insulin 4 lần/ngày; đo thêm khi có triệu chứng hạ glucose máu; tiến triển nặng, nhiễm trùng nặng, dùng corticoid hoặc phẫu thuật thì đo ít nhất 4 lần/ngày. Ngoại trú (mục 2 trang 82–83): ĐTĐ típ 2 dùng thuốc không phải insulin hay sulfonylurea chỉ cần đo 2–3 lần mỗi tuần, QARICA bắt quá 1 lần trong một ngày ở nhóm này. Nội trú: QARICA lấy mốc 2 lần/ngày khi ca không có insulin; 3 lần/ngày khi mọi insulin của ca là insulin trộn sẵn (hỗn hợp), cho phép thêm lần đo lúc đi ngủ tối đa 2 ngày trong 7 ngày; 4 lần/ngày khi có insulin khác; bỏ qua ca có corticoid, phẫu thuật, nhiễm trùng nặng, hạ glucose máu, hôn mê/toan ceton, ĐTĐ típ 1, hồi sức. ${NOT_PAYMENT}` },
  DM_ACEI_WITH_ARB: { title: GUIDELINE_2026_RULE_CODES.DM_ACEI_WITH_ARB, todo: `${QD4031}, mục điều trị tăng huyết áp ở người bệnh ĐTĐ (trang 40): "Không phối hợp ức chế men chuyển với ức chế thụ thể". Đối chiếu y lệnh: có phải đổi thuốc trong ngày (ngừng thuốc này, bắt đầu thuốc kia) hay dùng đồng thời. ${NOT_PAYMENT}` },
  DENGUE_NSAID: { title: GUIDELINE_2026_RULE_CODES.DENGUE_NSAID, todo: `${QD3848}, mục 3.1.2 (trang 16): thuốc hạ nhiệt chỉ được dùng paracetamol đơn chất; "Không dùng các thuốc NSAID như aspirin (acetylsalicylic acid), ibuprofen, diclofenac,… vì có thể gây xuất huyết, toan máu". Aspirin liều dự phòng ở người bệnh tim mạch: mục 5.7.2 (trang 46) chỉ nêu tăng nguy cơ xuất huyết, cần đối chiếu chỉ định tiếp tục. ${NOT_PAYMENT}` },
  DENGUE_CORTICOID_UNCOMPLICATED: { title: GUIDELINE_2026_RULE_CODES.DENGUE_CORTICOID_UNCOMPLICATED, todo: `${QD3848}, mục 3.1.2 (trang 16): "Không sử dụng corticoid trong điều trị SXHD không có biến chứng". Đối chiếu chỉ định khác của corticoid (hen, COPD, dị ứng, hội chứng thực bào máu…). ${NOT_PAYMENT}` },
  DM_STATIN_WITH_FIBRATE: { title: GUIDELINE_2026_RULE_CODES.DM_STATIN_WITH_FIBRATE, todo: `${QD4031}, mục điều trị rối loạn lipid máu (trang 43): "Không khuyến cáo phối hợp statin với fibrate, niacin hoặc thực phẩm bổ sung omega-3 vì không làm giảm thêm nguy cơ tim mạch"; ngoại lệ: triglycerid > 200 mg/dL (> 2,3 mmol/L) và HDL-C < 40 mg/dL (< 1,0 mmol/L) thì fenofibrate phối hợp statin cải thiện kết cục tim mạch. QARICA bỏ qua ca có mã tăng triglycerid (E78.1, E78.2, E78.3) hoặc có kết quả triglycerid trên 2,3; statin với gemfibrozil đã có ở quy tắc tương tác chống chỉ định (QĐ 5948) nên không lặp lại. Đối chiếu kết quả triglycerid, HDL-C trong hồ sơ. ${NOT_PAYMENT}` },
  DM_REFILL_BEFORE_SUPPLY_END: { title: GUIDELINE_2026_RULE_CODES.DM_REFILL_BEFORE_SUPPLY_END, todo: `${QD4031}, Bảng 2 (trang 19): tái khám 1–3 tháng, cấp thuốc trong 1–3 tháng; TT 26/2025/TT-BYT Điều 6 khoản 8 (tối đa 90 ngày với bệnh thuộc Phụ lục VII) và khoản 9 (cần điều chỉnh thuốc thì kê đơn mới thay thế đơn cũ). QARICA so hai lượt ngoại trú của cùng người bệnh: lượt sau cấp lại cùng mã thuốc khi thuốc lượt trước còn trên 7 ngày (ngày y lệnh trước + số ngày dùng − ngày y lệnh sau). Đối chiếu lý do: khám lại vì bất thường, đổi liều, mất thuốc, đi xa. ${NOT_PAYMENT}` },
  DENGUE_NS1_LATE: { title: GUIDELINE_2026_RULE_CODES.DENGUE_NS1_LATE, todo: `${QD3848}, mục 2.1.2.2 (trang 14): xét nghiệm tìm kháng nguyên NS1 từ ngày 1 đến ngày 7 của bệnh (ưu tiên 5 ngày đầu); IgM, IgG từ ngày thứ 5 nếu NS1 âm tính. Dữ liệu không có ngày khởi phát, nên QARICA chỉ dùng mốc chắc chắn: NS1 thực hiện từ 7 ngày sau ngày vào viện trở đi thì đã ít nhất ngày thứ 8 của bệnh. Đối chiếu bệnh án: sốt khởi phát trong thời gian nằm viện, hoặc sốt lại. ${NOT_PAYMENT}` },
  DENGUE_PARACETAMOL_OVER_4G: { title: GUIDELINE_2026_RULE_CODES.DENGUE_PARACETAMOL_OVER_4G, todo: `${QD3848}, mục 3.1.2 (trang 16): tổng liều paracetamol không quá 60 mg/kg/24 giờ, người lớn không quá 4 g/ngày. QARICA xét paracetamol đơn chất có một hàm lượng mg (hoặc g) trong tên/HAM_LUONG; liều ngày = hàm lượng × số lượng ÷ số ngày dùng (nội trú cộng theo ngày y lệnh); mốc = 60 mg/kg theo cân nặng (CAN_NANG, XML1) và không quá 4 g/ngày ở người từ 18 tuổi; trẻ em không có cân nặng thì không kết luận. Đối chiếu y lệnh thực tế. ${NOT_PAYMENT}` },
  DM_GESTATIONAL_ADMISSION_NO_CRITERIA: { title: GUIDELINE_2026_RULE_CODES.DM_GESTATIONAL_ADMISSION_NO_CRITERIA, todo: `${QD4031}, Phần ĐTĐ thai kỳ mục 6.1 tiêu chí nhập viện (trang 80): glucose máu rất cao cần bắt đầu tiêm insulin ngay (glucose đói > 6,9 mmol/L hoặc sau ăn > 11 mmol/L, HbA1c ≥ 6,5%, nguy cơ hoặc đang toan ceton); không kiểm soát được glucose máu bằng chế độ ăn, luyện tập hoặc đã tiêm insulin; glucose dao động nhiều; dấu hiệu bất thường về thai. QARICA chỉ xét hồ sơ nội trú có O24.4 và không có chẩn đoán khác (chuyển dạ, sinh, bất thường thai, bệnh khác), không có insulin, có kết quả glucose và mọi kết quả glucose ≤ 6,9, HbA1c < 6,5. Đối chiếu bệnh án lý do nhập viện. ${NOT_PAYMENT}` },
  DENGUE_IV_FLUID_NO_WARNING: { title: GUIDELINE_2026_RULE_CODES.DENGUE_IV_FLUID_NO_WARNING, todo: `${QD3848}, mục 3.1.1 bù dịch (trang 16): SXHD không dấu hiệu cảnh báo bù dịch sớm bằng đường uống; mục 3.2.1.4 (trang 17–18, trẻ em) và 3.2.2.2 (trang 19, người lớn): chỉ định truyền dịch khi có dấu hiệu cảnh báo, không uống được, có dấu hiệu mất nước, uống không đủ kèm Hct tăng, nôn nhiều. QARICA xét hồ sơ chỉ có A97.0, không có mã mất nước (E86), nôn (R11), sốc, rối loạn điện giải, có dịch truyền Ringer hoặc NaCl 0,9%/glucose từ 250 ml. Đối chiếu bệnh án (uống kém, Hct). ${NOT_PAYMENT}` },
  TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR: { title: GUIDELINE_2026_RULE_CODES.TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR, todo: `${QD4035}, bài 2 Viêm gân gấp ngón tay, mục IV.2.1 (trang 23): tiêm corticoid tại chỗ mỗi đợt cách nhau 3–6 tháng, mỗi năm không quá ba đợt. QARICA gộp các ngày tiêm cách nhau dưới 14 ngày thành một đợt (tiêm nhiều ngón), đếm theo người bệnh qua các hồ sơ; bắt đợt thứ tư trong 365 ngày. Khoảng cách dưới 90 ngày có quy tắc riêng. ${NOT_PAYMENT}` },
  TRIGGER_FINGER_STEROID_CONTRA: { title: GUIDELINE_2026_RULE_CODES.TRIGGER_FINGER_STEROID_CONTRA, todo: `${QD4035}, bài 2 Viêm gân gấp ngón tay, mục IV.2.1 (trang 23): chống chỉ định tuyệt đối tiêm corticoid tại chỗ khi tổn thương do nhiễm khuẩn, nấm, chưa loại trừ nhiễm khuẩn, nhiễm trùng trên hoặc gần vị trí tiêm (QARICA bắt theo mã L02.4, L03.0, L08, M00, M65.0, M65.1, B35.2, mức trung bình); chống chỉ định tương đối khi đang dùng thuốc chống đông hoặc có rối loạn đông máu (thuốc chống đông trong cùng hồ sơ hoặc đơn ngoại trú còn hạn tại ngày tiêm, mã D65–D69, Z92.1, mức thấp). Tăng huyết áp, ĐTĐ cũng là chống chỉ định tương đối nhưng chỉ cần điều trị, theo dõi nên không bắt. ${NOT_PAYMENT}` },
  DENGUE_ADMISSION_NO_CRITERIA: { title: GUIDELINE_2026_RULE_CODES.DENGUE_ADMISSION_NO_CRITERIA, todo: `${QD3848}, mục 3.1 (trang 15–16): phần lớn SXHD điều trị ngoại trú; chỉ định nhập viện khi sống một mình, nhà xa, gia đình không theo dõi được, trẻ nhũ nhi, thừa cân béo phì, phụ nữ có thai, người ≥ 60 tuổi, bệnh mạn tính kèm theo, không uống được; SXHD có dấu hiệu cảnh báo thì nhập viện (trang 17). Dữ liệu chỉ cho thấy tuổi, ICD; lý do xã hội và tình trạng uống phải đối chiếu bệnh án. ${NOT_PAYMENT}` },
};

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
const icdList = (l: ReviewLine) => (l.icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
export const hasIcdAny = (codes: string[], pats: string[]) => codes.some((c) => pats.some((p) => icdMatches(c, p)));
const dayOf = (l: ReviewLine) => (l.exec_date ?? l.order_date ?? "").slice(0, 10) || null;
const orderDay = (l: ReviewLine) => (l.order_date ?? "").slice(0, 10) || null;
const mk = (l: ReviewLine, rule_code: string, issue_type: FindingDraft["issue_type"], risk: FindingDraft["risk_level"], description: string): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type, risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null, description,
});

/** ĐTĐ típ 2 theo ICD-10 (E11). */
export const DM2 = ["E11"];
/** Mã sốt xuất huyết Dengue theo danh mục ICD-10 hiện hành (A97.0 không dấu hiệu cảnh báo, A97.1 có dấu hiệu cảnh báo, A97.2 nặng, A97.9 không xác định). */
const DENGUE = ["A97"];
const DENGUE_UNCOMPLICATED = ["A97.0"];
const DENGUE_WARNING_OR_SEVERE = ["A97.1", "A97.2"];

// ---------- ĐTĐ: xét nghiệm ----------
const FRUCTOSAMINE = /fructosamin/;
const HBA1C = /hba1c/;
/** Xét nghiệm định lượng insulin (không phải thuốc insulin). */
const INSULIN_LAB = (l: ReviewLine, k: string) => /(dinh luong|xet nghiem).*insulin|insulin \[?mau/.test(k) && !isDrugGroup(l.group_code) && !/peptid/.test(k);
const C_PEPTIDE = /c ?peptid/;
const CAPILLARY_GLUCOSE = /(glucose|duong (mau|huyet)).*(mao mach|tai giuong)|(mao mach|tai giuong).*(glucose|duong (mau|huyet))|test nhanh (glucose|duong (mau|huyet))/;
const INSULIN_DRUG = /insulin|mixtard|insulatard|actrapid|humulin|scilin|wosulin|novomix|novorapid|lantus|toujeo|levemir|tresiba|ryzodeg|apidra|humalog|glargin|detemir|degludec|aspart|lispro|glulisin/;
const CORTICOID_SYSTEMIC = /(dexamethason|methylprednisolon|methyl prednisolon|prednisolon|prednison|hydrocortison|betamethason|triamcinolon|solu ?medrol|medrol|depersolon)/;
const CORTICOID_LOCAL_FORM = /(kem|thuoc mo|mo boi|gel|nho mat|nho mui|nho tai|xit mui|xit hong|hit|khi dung|dang hit|thuoc bo|thuoc dan|dat am dao|truc trang|boi ngoai)/;
const ICU = /(hoi suc|\bicu\b|chong doc|cap cuu)/;
const DM_SEVERE_SKIP = ["E11.0", "E11.1", "E16.0", "E16.1", "E16.2", "A40", "A41", "R57", "R65", "J96", "E10"];

/** Insulin trộn sẵn (hỗn hợp) thường tiêm 2 mũi/ngày. */
const SULFONYLUREA = /\b(gliclazid\w*|glimepirid\w*|glibenclamid\w*|glipizid\w*|gliquidon\w*|diamicron|amaryl)\b/;
const INSULIN_PREMIX = /(mixtard|novomix|humalog mix|humulin (m3|30 ?70|70 ?30)|scilin m30|wosulin 30 ?70|30 ?70|70 ?30|50 ?50|25 ?75|75 ?25|hon hop|biphasic|\bmix\b|ryzodeg)/;

// ---------- ĐTĐ: thuốc ----------
const STATIN = /\b(atorvastatin|rosuvastatin|simvastatin|pravastatin|lovastatin|fluvastatin|pitavastatin)\b/;
const FIBRATE_ETC = /\b(fenofibrat\w*|bezafibrat\w*|ciprofibrat\w*|niacin|acid nicotinic|omega ?3|omacor)\b/;
const HIGH_TG_ICD = ["E78.1", "E78.2", "E78.3"];
const TRIGLYCERIDE = /triglycerid/;
const ACEI = /\b(captopril|enalapril|lisinopril|perindopril|ramipril|quinapril|benazepril|imidapril|trandolapril|zofenopril|fosinopril|cilazapril|moexipril)\b/;
const ARB = /\b(losartan|valsartan|irbesartan|telmisartan|candesartan|olmesartan|eprosartan|azilsartan|fimasartan)\b/;

// ---------- Dengue: thuốc ----------
const NSAID = /\b(aspirin|acetylsalicylic|acid acetylsalicylic|ibuprofen|dexibuprofen|diclofenac|naproxen|ketoprofen|dexketoprofen|meloxicam|piroxicam|tenoxicam|lornoxicam|celecoxib|etoricoxib|ketorolac|indomethacin|acid mefenamic|mefenamic|aceclofenac|nimesulid|loxoprofen|etodolac|nabumeton|flurbiprofen|sulindac|alpha ?chymotrypsin ?\+ ?diclofenac)\b/;
const CV_CHRONIC = ["I20~I25", "I63", "I64", "I65", "I66", "I69", "I70", "I48", "Z95"];
const CORTICOID_OTHER_INDICATION = ["J45", "J46", "J44", "T78", "T88.6", "L50", "L27", "D76.1", "D76.2", "R57", "R65", "G93.6", "E27", "D69.3", "M05", "M06", "M32", "M35", "N04", "C", "D61", "K50", "K51", "O60", "J96", "J80", "I40", "G04", "G61.0"];
const PARACETAMOL = /\b(paracetamol|acetaminophen|efferalgan|panadol|hapacol|partamol|tatanol)\b/;
const PARACETAMOL_COMBO = /(\+|codein|tramadol|ibuprofen|clorpheniramin|chlorpheniramin|phenylephrin|cafein|caffein|loratadin|dextromethorphan|methocarbamol|orphenadrin|pseudoephedrin)/;
/** Dịch truyền bù thể tích (Ringer; NaCl 0,9%/glucose từ 250 ml, loại chai pha thuốc nhỏ). */
const isVolumeFluid = (k: string) => /ringer/.test(k) || (/(natri clorid|nacl) 0 9|(glucose|dextrose) 5\b/.test(k) && [...k.matchAll(/(\d+) ?ml\b/g)].some((m) => Number(m[1]) >= 250));
const DENGUE_FLUID_OK = ["E86", "R11", "R57", "R65", "E87", "A08", "A09", "K52", "O21", "R63.0", "R63.4"];
const DENGUE_NS1 = /dengue.*ns1|ns1.*dengue|ns1 ?ag/;

// ---------- YHCT tập IV: ngón tay lò xo ----------
/** Thủ thuật tiêm corticoid tại chỗ ở ca ngón tay lò xo (cùng cách nhận dạng với quy tắc khoảng cách 90 ngày). */
export const isTriggerFingerInjection = (k: string, codes: string[]) => /^tiem|phong be/.test(k) && /(bao gan|gan gap|ngon tay lo xo|ngon lo xo|canh khop|quanh khop|diem dau|phong be)/.test(k) && hasIcdAny(codes, ["M65.3"]);
const ANTICOAGULANT = /\b(warfarin|acenocoumarol|sintrom|rivaroxaban|xarelto|apixaban|eliquis|dabigatran|pradaxa|edoxaban|heparin|enoxaparin|lovenox|fondaparinux|nadroparin|fraxiparin\w*|dalteparin)\b/;
const COAG_DISORDER = ["D65~D69", "Z92.1"];
const LOCAL_INFECTION = ["L02.4", "L03.0", "L08", "M00", "M65.0", "M65.1", "B35.2"];

/** Tiêu chí nhập viện thấy được từ ICD (bệnh mạn tính kèm, thai, béo phì) — mục 3.1 trang 16. */
const DENGUE_ADMIT_ICD = ["O", "Z33", "Z34", "Z35", "E66", "N18", "N19", "I50", "I11", "I13", "I20~I25", "I48", "K70~K77", "J44", "J45", "E10~E14", "D55~D59", "D50", "D61", "B20~B24", "C"];

export function runGuideline2026Checks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(GUIDELINE_2026_RULE_CODES));
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
  const patientLines = new Map<string, ReviewLine[]>();
  for (const l of lines) { const p = (l.patient_code ?? "").trim().toLowerCase(); if (p) { const a = patientLines.get(p); if (a) a.push(l); else patientLines.set(p, [l]); } }

  for (const g of byCase.values()) {
    const keyed = g.map((l) => ({ l, k: norm(l) })).filter((x) => x.k);
    const codes = [...new Set(g.flatMap(icdList))];
    const dm2 = hasIcdAny(codes, DM2);
    const pregnant = hasIcdAny(codes, ["O", "Z33", "Z34", "Z35"]);

    if (dm2) {
      // Fructosamin cùng ngày thực hiện với HbA1c (Bảng 2.1 trang 18).
      const fru = keyed.filter((x) => FRUCTOSAMINE.test(x.k));
      const hba = keyed.filter((x) => HBA1C.test(x.k));
      for (const x of fru) {
        if (!dayOf(x.l)) { R.noData("DM_FRUCTOSAMINE_WITH_HBA1C", "Thiếu ngày thực hiện/ngày y lệnh"); continue; }
        if (pregnant || hasIcdAny(codes, ["D50~D64"])) { R.ok("DM_FRUCTOSAMINE_WITH_HBA1C"); continue; } // thai, thiếu máu: HbA1c có thể không tin cậy
        R.ok("DM_FRUCTOSAMINE_WITH_HBA1C");
        const h = hba.find((y) => dayOf(y.l) === dayOf(x.l));
        if (h) out.push(mk(x.l, "DM_FRUCTOSAMINE_WITH_HBA1C", "CAN_LAM_SANG_LAP", "LOW", `Fructosamin cùng ngày ${dayOf(x.l)} với ${h.l.item_code}${h.l.item_name ? ` (${h.l.item_name})` : ""} ở người bệnh ĐTĐ típ 2. ${QD4031}, Bảng 2.1 trang 18: Fructosamin "mỗi lần khám, trừ lần khám có làm HbA1c". ${NOT_PAYMENT}`));
      }
      // Insulin và C-peptide cùng ngày (Bảng 2.1 trang 18: "Làm C-peptide hoặc insulin").
      if (!hasIcdAny(codes, ["E16", "E10", "D13.7", "C25.4"])) {
        const ins = keyed.filter((x) => INSULIN_LAB(x.l, x.k));
        const cpe = keyed.filter((x) => C_PEPTIDE.test(x.k) && !isDrugGroup(x.l.group_code));
        for (const x of cpe) {
          if (!dayOf(x.l)) { R.noData("DM_INSULIN_WITH_C_PEPTIDE", "Thiếu ngày thực hiện/ngày y lệnh"); continue; }
          R.ok("DM_INSULIN_WITH_C_PEPTIDE");
          const y = ins.find((i) => dayOf(i.l) === dayOf(x.l));
          if (!y) continue;
          const [keep, flag] = (x.l.amount ?? 0) >= (y.l.amount ?? 0) ? [x.l, y.l] : [y.l, x.l];
          out.push(mk(flag, "DM_INSULIN_WITH_C_PEPTIDE", "CAN_LAM_SANG_LAP", "LOW", `Định lượng insulin và C-peptide cùng ngày ${dayOf(x.l)} (dòng còn lại: ${keep.item_code}) ở người bệnh ĐTĐ típ 2. ${QD4031}, Bảng 2.1 trang 18: "Làm C-peptide hoặc insulin". ${NOT_PAYMENT}`));
        }
      }
      // Glucose mao mạch nội trú (Bảng 11.1 trang 82).
      const cap = keyed.filter((x) => CAPILLARY_GLUCOSE.test(x.k) && !isDrugGroup(x.l.group_code));
      if (cap.length) {
        const inpatient = g.some((l) => { const v = visitKind(l.visit_type); return v === "INPATIENT" || v === "DAY_INPATIENT"; });
        const kinds = new Set(g.map((l) => visitKind(l.visit_type)));
        if (kinds.has("MISSING") && kinds.size === 1) R.noData("DM_CAPILLARY_GLUCOSE_OVER_DAILY", "Thiếu loại KCB (MA_LOAI_KCB), không biết nội trú");
        else if (!inpatient) {
          // Ngoại trú (mục 2 trang 82–83): ĐTĐ típ 2 dùng thuốc không phải insulin hay sulfonylurea chỉ cần đo 2–3 lần mỗi tuần → quá 1 lần trong một ngày khám là bất thường.
          const hypoDrug = keyed.some((x) => (isDrugGroup(x.l.group_code) || !x.l.group_code) && (INSULIN_DRUG.test(x.k) || SULFONYLUREA.test(x.k)));
          if (hypoDrug || hasIcdAny(codes, ["E10", "E16", "E11.0", "E11.1", "O"])) R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY");
          else {
            const perDay = new Map<string, ReviewLine[]>();
            for (const x of cap) { const d = dayOf(x.l); const q = qtyOf(x.l); if (!d || q === null) { R.noData("DM_CAPILLARY_GLUCOSE_OVER_DAILY", "Thiếu ngày hoặc số lượng của dòng glucose mao mạch"); continue; } R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY"); perDay.set(d, [...(perDay.get(d) ?? []), x.l]); }
            for (const [d, ls] of perDay) {
              const n = ls.reduce((a, l) => a + (qtyOf(l) ?? 0), 0);
              if (n > 1 + 1e-9) out.push(mk(ls[ls.length - 1], "DM_CAPILLARY_GLUCOSE_OVER_DAILY", "CAN_LAM_SANG_LAP", "LOW", `Glucose máu mao mạch ${n} lần ngày ${d} ở lượt ngoại trú ĐTĐ típ 2 không dùng insulin hay sulfonylurea. ${QD4031}, Phần 11 mục 2 trang 82–83: nhóm này chỉ cần đo 2–3 lần mỗi tuần. Đối chiếu chỉ định (triệu chứng hạ glucose máu). ${NOT_PAYMENT}`));
            }
          }
        }
        else {
          const icu = g.some((l) => ICU.test(normHeader(l.department ?? "")) || ICU.test(normHeader(l.exec_department ?? "")) || (isBedGroup(l.group_code) && /hoi suc/.test(norm(l))));
          const corticoid = keyed.some((x) => isDrugGroup(x.l.group_code) && CORTICOID_SYSTEMIC.test(x.k) && !CORTICOID_LOCAL_FORM.test(x.k));
          const surgery = keyed.some((x) => /^phau thuat/.test(x.k) || isSurgeryGroup(x.l.group_code));
          if (icu || corticoid || surgery || hasIcdAny(codes, DM_SEVERE_SKIP)) R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY");
          else {
            const insulins = keyed.filter((x) => isDrugGroup(x.l.group_code) && INSULIN_DRUG.test(x.k));
            const insulin = insulins.length > 0;
            const premixOnly = insulin && insulins.every((x) => INSULIN_PREMIX.test(x.k));
            const limit = !insulin ? 2 : premixOnly ? 3 : 4;
            const bedtimeDays: string[] = [];
            const perDay = new Map<string, ReviewLine[]>();
            for (const x of cap) {
              const d = dayOf(x.l); const q = qtyOf(x.l);
              if (!d || q === null) { R.noData("DM_CAPILLARY_GLUCOSE_OVER_DAILY", "Thiếu ngày hoặc số lượng của dòng glucose mao mạch"); continue; }
              R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY");
              perDay.set(d, [...(perDay.get(d) ?? []), x.l]);
            }
            for (const [d, ls] of [...perDay].sort((a, b) => a[0].localeCompare(b[0]))) {
              const n = ls.reduce((a, l) => a + (qtyOf(l) ?? 0), 0);
              if (premixOnly && n > 3 + 1e-9 && n <= 4 + 1e-9) {
                // Bảng 11.1: tiêm 2 mũi insulin hỗn hợp đo 3 lần/ngày, đo lúc đi ngủ 1–2 lần/tuần → cho phép 2 ngày có 4 lần trong 7 ngày.
                const recent = bedtimeDays.filter((x) => (Date.parse(d) - Date.parse(x)) / 86400000 < 7);
                bedtimeDays.push(d);
                if (recent.length < 2) continue;
              }
              const why = !insulin ? "không thấy y lệnh insulin trong dữ liệu (mốc 2 lần/ngày)" : premixOnly ? "chỉ dùng insulin trộn sẵn (mốc 3 lần/ngày, thêm lần đo lúc đi ngủ tối đa 2 ngày trong 7 ngày)" : "có dùng insulin (mốc 4 lần/ngày)";
              if (n > limit + 1e-9) out.push(mk(ls[ls.length - 1], "DM_CAPILLARY_GLUCOSE_OVER_DAILY", "CAN_LAM_SANG_LAP", "LOW", `Glucose máu mao mạch ${n} lần ngày ${d}, ca nội trú ĐTĐ típ 2 ${why}. ${QD4031}, Bảng 11.1 trang 82; đo thêm khi có triệu chứng hạ glucose máu. Đối chiếu bảng theo dõi và số mũi insulin. ${NOT_PAYMENT}`));
            }
          }
        }
      }
      // ƯCMC + ƯCTT cùng ngày y lệnh (trang 40).
      const drugs = keyed.filter((x) => isDrugGroup(x.l.group_code) || !x.l.group_code);
      const acei = drugs.filter((x) => ACEI.test(x.k)); const arb = drugs.filter((x) => ARB.test(x.k));
      for (const x of arb) {
        if (!acei.length) break;
        if (!orderDay(x.l)) { R.noData("DM_ACEI_WITH_ARB", "Thiếu ngày y lệnh"); continue; }
        R.ok("DM_ACEI_WITH_ARB");
        const y = acei.find((a) => orderDay(a.l) === orderDay(x.l));
        if (y) out.push(mk(x.l, "DM_ACEI_WITH_ARB", "THUOC_NGOAI_PHAC_DO", "MEDIUM", `Ức chế thụ thể ${x.l.item_name ?? x.l.item_code} cùng ngày y lệnh ${orderDay(x.l)} với ức chế men chuyển ${y.l.item_name ?? y.l.item_code} ở người bệnh ĐTĐ típ 2. ${QD4031}, trang 40: "Không phối hợp ức chế men chuyển với ức chế thụ thể". Đối chiếu có phải đổi thuốc trong ngày. ${NOT_PAYMENT}`));
      }
      // Statin + fibrat/niacin/omega-3 cùng ngày y lệnh (trang 43).
      const statins = drugs.filter((x) => STATIN.test(x.k));
      const others = drugs.filter((x) => FIBRATE_ETC.test(x.k) && !STATIN.test(x.k));
      if (statins.length && others.length) {
        const pid = (g[0].patient_code ?? "").toLowerCase();
        const tgHigh = hasIcdAny(codes, HIGH_TG_ICD) || (pid ? patientLines.get(pid) ?? g : g).some((l) => TRIGLYCERIDE.test(norm(l)) && typeof l.result_value === "number" && l.result_value > 2.3);
        for (const x of others) {
          if (!orderDay(x.l)) { R.noData("DM_STATIN_WITH_FIBRATE", "Thiếu ngày y lệnh"); continue; }
          R.ok("DM_STATIN_WITH_FIBRATE");
          if (tgHigh) continue;
          const y = statins.find((a) => orderDay(a.l) === orderDay(x.l));
          if (y) out.push(mk(x.l, "DM_STATIN_WITH_FIBRATE", "THUOC_NGOAI_PHAC_DO", "LOW", `${x.l.item_name ?? x.l.item_code} cùng ngày y lệnh ${orderDay(x.l)} với statin ${y.l.item_name ?? y.l.item_code} ở người bệnh ĐTĐ típ 2, không thấy mã tăng triglycerid hay kết quả triglycerid trên 2,3 mmol/L. ${QD4031}, trang 43: không khuyến cáo phối hợp statin với fibrate, niacin hoặc omega-3; ngoại lệ triglycerid > 2,3 mmol/L và HDL-C < 1,0 mmol/L. ${NOT_PAYMENT}`));
        }
      } else if (statins.length || others.length) R.ok("DM_STATIN_WITH_FIBRATE");
    }

    // ---------- ĐTĐ thai kỳ: tiêu chí nhập viện (trang 80) ----------
    if (hasIcdAny(codes, ["O24.4"]) && g.some((l) => visitKind(l.visit_type) === "INPATIENT")) {
      const otherDx = codes.filter((c) => !["O24.4", "O24.9", "Z33", "Z34", "Z35"].some((p) => icdMatches(c, p)));
      const insulinUsed = keyed.some((x) => (isDrugGroup(x.l.group_code) || !x.l.group_code) && INSULIN_DRUG.test(x.k) && !INSULIN_LAB(x.l, x.k));
      const glu = keyed.filter((x) => /glucose|duong (mau|huyet)/.test(x.k) && !isDrugGroup(x.l.group_code) && typeof x.l.result_value === "number");
      const a1c = keyed.filter((x) => HBA1C.test(x.k) && typeof x.l.result_value === "number");
      if (otherDx.length || insulinUsed) R.ok("DM_GESTATIONAL_ADMISSION_NO_CRITERIA");
      else if (!glu.length) R.noData("DM_GESTATIONAL_ADMISSION_NO_CRITERIA", "Không có kết quả glucose máu trong dữ liệu");
      else {
        R.ok("DM_GESTATIONAL_ADMISSION_NO_CRITERIA");
        const maxG = Math.max(...glu.map((x) => x.l.result_value as number));
        const maxA = a1c.length ? Math.max(...a1c.map((x) => x.l.result_value as number)) : null;
        if (maxG <= 6.9 && (maxA === null || maxA < 6.5)) {
          const anchorLine = g.find((l) => isBedGroup(l.group_code)) ?? g[0];
          out.push(mk(anchorLine, "DM_GESTATIONAL_ADMISSION_NO_CRITERIA", "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "LOW", `Hồ sơ nội trú ĐTĐ thai kỳ (O24.4) không có chẩn đoán khác, không dùng insulin; glucose cao nhất ${maxG}${maxA !== null ? `, HbA1c ${maxA}` : ""}, chưa tới mốc glucose > 6,9 mmol/L${maxA !== null ? ", HbA1c ≥ 6,5%" : ""}. ${QD4031}, ĐTĐ thai kỳ mục 6.1 trang 80: nhập viện khi glucose rất cao cần tiêm insulin, không kiểm soát được glucose, glucose dao động nhiều, bất thường về thai. Đối chiếu bệnh án lý do nhập viện. ${NOT_PAYMENT}`));
        }
      }
    }

    // ---------- Sốt xuất huyết Dengue ----------
    if (hasIcdAny(codes, DENGUE)) {
      const drugs = keyed.filter((x) => isDrugGroup(x.l.group_code) || !x.l.group_code);
      for (const x of drugs) {
        if (!NSAID.test(x.k)) continue;
        R.ok("DENGUE_NSAID");
        const aspirinCv = /aspirin|acetylsalicylic/.test(x.k) && hasIcdAny(codes, CV_CHRONIC);
        out.push(mk(x.l, "DENGUE_NSAID", "THUOC_NGOAI_PHAC_DO", aspirinCv ? "LOW" : "MEDIUM", `${x.l.item_name ?? x.l.item_code} ở ca có chẩn đoán sốt xuất huyết Dengue. ${QD3848}, mục 3.1.2 trang 16: chỉ dùng paracetamol đơn chất, không dùng NSAID (aspirin, ibuprofen, diclofenac…).${aspirinCv ? " Ca có bệnh tim mạch mạn tính: aspirin có thể là thuốc dự phòng đang dùng (mục 5.7.2 trang 46 nêu tăng nguy cơ xuất huyết), đối chiếu chỉ định tiếp tục." : ""} ${NOT_PAYMENT}`));
      }
      if (!drugs.some((x) => NSAID.test(x.k))) R.ok("DENGUE_NSAID");

      const uncomplicated = hasIcdAny(codes, DENGUE_UNCOMPLICATED) && !hasIcdAny(codes, DENGUE_WARNING_OR_SEVERE);
      const corticoids = drugs.filter((x) => CORTICOID_SYSTEMIC.test(x.k) && !CORTICOID_LOCAL_FORM.test(x.k));
      if (corticoids.length) {
        R.ok("DENGUE_CORTICOID_UNCOMPLICATED");
        if (uncomplicated && !hasIcdAny(codes, CORTICOID_OTHER_INDICATION)) for (const x of corticoids) out.push(mk(x.l, "DENGUE_CORTICOID_UNCOMPLICATED", "THUOC_NGOAI_PHAC_DO", "LOW", `${x.l.item_name ?? x.l.item_code} (corticoid toàn thân) ở ca sốt xuất huyết Dengue mã không dấu hiệu cảnh báo, không thấy chẩn đoán biến chứng hay chỉ định corticoid khác. ${QD3848}, mục 3.1.2 trang 16: không sử dụng corticoid trong SXHD không có biến chứng. ${NOT_PAYMENT}`));
      }

      // NS1 từ ngày thứ 8 của bệnh (trang 14): mốc chắc chắn = ngày thực hiện ≥ ngày vào viện + 7.
      for (const x of keyed.filter((y) => DENGUE_NS1.test(y.k) && !isDrugGroup(y.l.group_code))) {
        const d = dayOf(x.l); const adm = (x.l.admit_date ?? g.find((l) => l.admit_date)?.admit_date ?? "").slice(0, 10);
        if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(adm)) { R.noData("DENGUE_NS1_LATE", "Thiếu ngày vào viện hoặc ngày thực hiện"); continue; }
        R.ok("DENGUE_NS1_LATE");
        const gap = Math.round((Date.parse(d) - Date.parse(adm)) / 86400000);
        if (gap >= 7) out.push(mk(x.l, "DENGUE_NS1_LATE", "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "LOW", `Xét nghiệm NS1 Dengue ngày ${d}, ${gap} ngày sau ngày vào viện ${adm}, tức ít nhất ngày thứ ${gap + 1} của bệnh. ${QD3848}, mục 2.1.2.2 trang 14: NS1 từ ngày 1 đến ngày 7 (ưu tiên 5 ngày đầu), sau đó dùng IgM/IgG. Đối chiếu bệnh án nếu sốt khởi phát hoặc sốt lại trong thời gian nằm viện. ${NOT_PAYMENT}`));
      }
      // Paracetamol: ≤ 60 mg/kg/24 giờ, người lớn ≤ 4 g/ngày (trang 16).
      const ages0 = g.map((l) => ageOf(l)).filter((a): a is number => a !== null);
      const kg = g.map((l) => l.weight_kg).find((w): w is number => typeof w === "number" && w > 0) ?? null;
      const paras = drugs.filter((x) => PARACETAMOL.test(x.k) && !PARACETAMOL_COMBO.test(x.k));
      if (paras.length) {
        const adult = ages0.length ? Math.min(...ages0) >= 18 : null;
        const limit = kg !== null ? Math.min(60 * kg, adult === false ? Infinity : 4000) : adult ? 4000 : null;
        if (limit === null) R.noData("DENGUE_PARACETAMOL_OVER_4G", adult === false ? "Trẻ em thiếu cân nặng (CAN_NANG)" : "Thiếu ngày sinh/tuổi và cân nặng");
        else {
          const perDay = new Map<string, { mg: number; l: ReviewLine }>();
          for (const x of paras) {
            const mg = paracetamolMg(x.k) ?? paracetamolMg(normHeader(x.l.strength ?? "")); const q = x.l.quantity; const od = orderDay(x.l);
            if (mg === null || q === null || q === undefined || q <= 0 || !od) { R.noData("DENGUE_PARACETAMOL_OVER_4G", "Thiếu hàm lượng, số lượng hoặc ngày y lệnh"); continue; }
            R.ok("DENGUE_PARACETAMOL_OVER_4G");
            const days = x.l.drug_days && x.l.drug_days > 0 ? x.l.drug_days : 1;
            const cur = perDay.get(od); perDay.set(od, { mg: (cur?.mg ?? 0) + (mg * q) / days, l: cur?.l ?? x.l });
          }
          const why = kg !== null ? `mốc ${Math.round(limit).toLocaleString("vi-VN")} mg/ngày theo cân nặng ${kg} kg × 60 mg/kg${adult === false ? "" : ", không quá 4 g/ngày"}` : "người lớn không quá 4 g/ngày";
          for (const [d, v] of perDay) if (v.mg > limit + 1e-6) out.push(mk(v.l, "DENGUE_PARACETAMOL_OVER_4G", "THUOC_NGOAI_PHAC_DO", "MEDIUM", `Paracetamol khoảng ${Math.round(v.mg).toLocaleString("vi-VN")} mg/ngày (ngày y lệnh ${d}) ở người bệnh sốt xuất huyết Dengue, vượt ${why}. ${QD3848}, mục 3.1.2 trang 16: tổng liều không quá 60 mg/kg/24 giờ, người lớn không quá 4 g/ngày. Đối chiếu y lệnh thực tế và số ngày dùng. ${NOT_PAYMENT}`));
        }
      }

      // Truyền dịch ở SXHD không dấu hiệu cảnh báo (trang 16–19).
      {
        const fluids = drugs.filter((x) => isVolumeFluid(x.k));
        if (fluids.length) {
          R.ok("DENGUE_IV_FLUID_NO_WARNING");
          if (uncomplicated && !hasIcdAny(codes, DENGUE_FLUID_OK)) out.push(mk(fluids[0].l, "DENGUE_IV_FLUID_NO_WARNING", "THUOC_NGOAI_PHAC_DO", "LOW", `${fluids[0].l.item_name ?? fluids[0].l.item_code}${fluids.length > 1 ? ` (và ${fluids.length - 1} dòng dịch truyền khác)` : ""} ở hồ sơ sốt xuất huyết Dengue mã không dấu hiệu cảnh báo, không thấy mã mất nước, nôn, sốc. ${QD3848}, mục 3.1.1 trang 16: bù dịch sớm đường uống; truyền dịch khi có dấu hiệu cảnh báo, không uống được, mất nước, uống không đủ kèm Hct tăng (trang 17–19). Đối chiếu bệnh án. ${NOT_PAYMENT}`));
        }
      }

      // Nhập viện SXHD không dấu hiệu cảnh báo, không thấy tiêu chí nhập viện trong dữ liệu (trang 15–16).
      const inpatient = g.some((l) => visitKind(l.visit_type) === "INPATIENT");
      if (inpatient && uncomplicated) {
        const ages = g.map((l) => ageOf(l)).filter((a): a is number => a !== null);
        if (!ages.length) R.noData("DENGUE_ADMISSION_NO_CRITERIA", "Thiếu ngày sinh/tuổi để xét tiêu chí nhũ nhi, người ≥ 60 tuổi");
        else {
          R.ok("DENGUE_ADMISSION_NO_CRITERIA");
          const age = Math.min(...ages);
          if (age >= 1 && age < 60 && !hasIcdAny(codes, DENGUE_ADMIT_ICD)) {
            const anchor = g.find((l) => isBedGroup(l.group_code)) ?? g[0];
            out.push(mk(anchor, "DENGUE_ADMISSION_NO_CRITERIA", "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "LOW", `Ca nội trú sốt xuất huyết Dengue mã không dấu hiệu cảnh báo (${codes.filter((c) => DENGUE.some((d) => icdMatches(c, d))).join(", ")}), tuổi ${age}, không thấy thai, béo phì hay bệnh mạn tính kèm theo trong ICD. ${QD3848}, mục 3.1 trang 15–16: phần lớn điều trị ngoại trú; đối chiếu bệnh án lý do nhập viện (sống một mình, nhà xa, gia đình không theo dõi được, không uống được, dấu hiệu cảnh báo xuất hiện sau). ${NOT_PAYMENT}`));
          }
        }
      }
    }
  }
  out.push(...patientChecks(byCase, R));
  return out;
}

/** Quy tắc so nhiều hồ sơ của cùng người bệnh (theo mã người bệnh). */
function patientChecks(byCase: Map<string, ReviewLine[]>, R: EvidenceRecorder): FindingDraft[] {
  const out: FindingDraft[] = [];
  const byPatient = new Map<string, ReviewLine[][]>();
  for (const g of byCase.values()) {
    const p = (g.find((l) => l.patient_code)?.patient_code ?? "").trim().toLowerCase();
    if (!p) continue;
    byPatient.set(p, [...(byPatient.get(p) ?? []), g]);
  }
  const DAY = 86400000;
  for (const cases of byPatient.values()) {
    const all = cases.flat();
    const codes = [...new Set(all.flatMap(icdList))];

    // ĐTĐ típ 2: cấp lại cùng thuốc khi thuốc lần trước còn trên 7 ngày (Bảng 2 trang 19; TT 26/2025 Điều 6).
    if (hasIcdAny(codes, DM2)) {
      const rx: { l: ReviewLine; code: string; start: number; end: number; ref: string }[] = [];
      for (const g of cases) {
        const vk = visitKind(g.find((l) => l.visit_type)?.visit_type);
        if (!OUTPATIENT_PRESCRIBING_KINDS.has(vk)) continue;
        for (const l of g) {
          if (!(isDrugGroup(l.group_code) || !l.group_code) || !norm(l)) continue;
          const od = orderDay(l);
          if (!od || l.drug_days == null || l.drug_days <= 0) { if (isDrugGroup(l.group_code)) R.noData("DM_REFILL_BEFORE_SUPPLY_END", "Dòng thuốc ngoại trú thiếu ngày y lệnh hoặc số ngày dùng"); continue; }
          const t = Date.parse(od); if (!Number.isFinite(t)) continue;
          rx.push({ l, code: (l.item_code || norm(l)).toLowerCase(), start: t, end: t + l.drug_days * DAY, ref: l.case_ref.toLowerCase() });
        }
      }
      const byDrug = new Map<string, typeof rx>();
      for (const r of rx) byDrug.set(r.code, [...(byDrug.get(r.code) ?? []), r]);
      for (const list of byDrug.values()) {
        list.sort((a, b) => a.start - b.start);
        for (let i = 1; i < list.length; i++) {
          const b = list[i];
          const prev = list.slice(0, i).filter((a) => a.ref !== b.ref);
          if (!prev.length) continue;
          R.ok("DM_REFILL_BEFORE_SUPPLY_END");
          const a = prev.reduce((m, x) => (x.end > m.end ? x : m));
          const left = Math.round((a.end - b.start) / DAY);
          if (left > 7) out.push(mk(b.l, "DM_REFILL_BEFORE_SUPPLY_END", "THUOC_NGOAI_PHAC_DO", "LOW", `${b.l.item_name ?? b.l.item_code} cấp lại ngày ${orderDay(b.l)} khi lần cấp ngày ${orderDay(a.l)} (${a.l.drug_days} ngày, hồ sơ ${a.l.case_ref}) còn khoảng ${left} ngày thuốc, người bệnh ĐTĐ típ 2. ${QD4031}, Bảng 2 trang 19: tái khám 1–3 tháng, cấp thuốc trong 1–3 tháng; TT 26/2025/TT-BYT Điều 6 khoản 9: điều chỉnh thuốc thì kê đơn mới thay thế đơn cũ. Đối chiếu lý do khám sớm, đổi liều. ${NOT_PAYMENT}`));
        }
      }
    }

    // Ngón tay lò xo: số đợt tiêm/12 tháng và chống chỉ định (trang 23).
    const inj: { l: ReviewLine; t: number; d: string; g: ReviewLine[] }[] = [];
    for (const g of cases) {
      const gc = [...new Set(g.flatMap(icdList))];
      for (const l of g) { const k = norm(l); if (k && !isDrugGroup(l.group_code) && isTriggerFingerInjection(k, gc)) { const d = dayOf(l); if (!d) { R.noData("TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR", "Thiếu ngày thực hiện"); continue; } inj.push({ l, t: Date.parse(d), d, g }); } }
    }
    if (!inj.length) continue;
    inj.sort((a, b) => a.t - b.t);
    const rounds: typeof inj = [];
    for (const x of inj) { const last = rounds[rounds.length - 1]; if (!last || x.t - last.t >= 14 * DAY) rounds.push(x); }
    R.ok("TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR");
    for (let i = 3; i < rounds.length; i++) {
      if (rounds[i].t - rounds[i - 3].t < 365 * DAY) out.push(mk(rounds[i].l, "TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR", "CAN_LAM_SANG_LAP", "LOW", `Đợt tiêm corticoid tại chỗ ngón tay lò xo thứ 4 trong 365 ngày (các đợt ${rounds.slice(i - 3, i + 1).map((r) => r.d).join(", ")}). ${QD4035}, bài 2 mục IV.2.1 trang 23: mỗi năm không quá ba đợt. Đối chiếu vị trí ngón tiêm (ngón khác nhau) và chỉ định phẫu thuật. ${NOT_PAYMENT}`));
    }
    const anticoagRx = all.filter((l) => (isDrugGroup(l.group_code) || !l.group_code) && ANTICOAGULANT.test(norm(l)));
    for (const x of inj) {
      R.ok("TRIGGER_FINGER_STEROID_CONTRA");
      const gc = [...new Set(x.g.flatMap(icdList))];
      if (hasIcdAny(gc, LOCAL_INFECTION)) { out.push(mk(x.l, "TRIGGER_FINGER_STEROID_CONTRA", "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "MEDIUM", `Tiêm corticoid tại chỗ ngón tay lò xo ngày ${x.d} ở hồ sơ có mã nhiễm khuẩn/nấm tại chỗ (${gc.filter((c) => LOCAL_INFECTION.some((p) => icdMatches(c, p))).join(", ")}). ${QD4035}, bài 2 mục IV.2.1 trang 23: chống chỉ định tuyệt đối khi tổn thương nhiễm khuẩn, nấm, chưa loại trừ nhiễm khuẩn, nhiễm trùng trên hoặc gần vị trí tiêm. Đối chiếu vị trí tổn thương. ${NOT_PAYMENT}`)); continue; }
      const sameCase = anticoagRx.find((l) => l.case_ref.toLowerCase() === x.l.case_ref.toLowerCase());
      const active = sameCase ?? anticoagRx.find((l) => { const od = orderDay(l); if (!od || !l.drug_days) return false; const s = Date.parse(od); return s <= x.t && x.t < s + l.drug_days * DAY; });
      const coag = hasIcdAny(gc, COAG_DISORDER);
      if (active || coag) out.push(mk(x.l, "TRIGGER_FINGER_STEROID_CONTRA", "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "LOW", `Tiêm corticoid tại chỗ ngón tay lò xo ngày ${x.d} ${active ? `khi đang dùng thuốc chống đông (${active.item_name ?? active.item_code}${active.case_ref.toLowerCase() === x.l.case_ref.toLowerCase() ? ", cùng hồ sơ" : `, đơn ngày ${orderDay(active)}`})` : "ở hồ sơ có mã rối loạn đông máu"}. ${QD4035}, bài 2 mục IV.2.1 trang 23: chống chỉ định tương đối khi đang dùng thuốc chống đông hoặc có rối loạn đông máu. Đối chiếu đánh giá đông máu trước tiêm. ${NOT_PAYMENT}`));
    }
  }
  return out;
}

/** Hàm lượng paracetamol (mg) của một đơn vị: một giá trị "… mg" hoặc "… g" (vd 1g/100ml). Dạng mg/ml không có thể tích thì không tính. */
function paracetamolMg(k: string): number | null {
  if (/mg\s*\/?\s*ml\b/.test(k)) return null;
  const mg = [...k.matchAll(/(\d+(?:[.,]\d+)?)\s*mg\b/g)];
  if (mg.length === 1) return Number(mg[0][1].replace(",", "."));
  if (mg.length > 1) return null;
  const g = [...k.matchAll(/(\d+(?:[.,]\d+)?)\s*g\b/g)];
  return g.length === 1 ? Number(g[0][1].replace(",", ".")) * 1000 : null;
}

/** Tuổi (năm tròn) theo ngày sinh tại ngày vào viện/ngày y lệnh; dự phòng cột tuổi. */
function ageOf(l: ReviewLine): number | null {
  const at = (l.admit_date ?? l.order_date ?? "").slice(0, 10);
  const b = (l.birth_date ?? "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(b) && /^\d{4}-\d{2}-\d{2}$/.test(at)) {
    let a = Number(at.slice(0, 4)) - Number(b.slice(0, 4));
    if (at.slice(5) < b.slice(5)) a -= 1;
    return a >= 0 && a <= 130 ? a : null;
  }
  return typeof l.age_years === "number" && Number.isFinite(l.age_years) && l.age_years >= 0 && l.age_years <= 130 ? Math.floor(l.age_years) : null;
}
