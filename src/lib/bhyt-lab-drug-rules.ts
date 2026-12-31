import { isBedGroup, isDrugGroup, isSupplyGroup, maNhomKind } from "./bhyt-ma-nhom";
import { sameDoneDay, sameOrderDay } from "./bhyt-same-day";
import { normHeader } from "./technique-sources";
import { IOL_PAY_CAP, STENT_PAY_CAPS, TT24_EFFECTIVE } from "./bhyt-vtyt-pay-caps";
import { icdContraAdvice, icdMismatchAdvice } from "./bhyt-icd-advice";
import { icdMatches } from "./bhyt-review-engine";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import type { PairRule } from "./bhyt-dvkt-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { visitKind } from "./bhyt-data-quality";
import { tt24Applicability } from "./bhyt-legal-versions";
import { EXCESS_NOTE, excessByLine, qtyKnown, qtyOf } from "./bhyt-excess";
import { DRUG_CONTRA_ICD_SUPPLEMENT, DRUG_CONTRA_ICD_TOPIC } from "./bhyt-drug-safety-supplement";
import { DRUG_CONTRA_ICD, DRUG_CONTRA_PAIRS, DRUG_MIN_AGE, type DrugName } from "./bhyt-drug-safety-data";
import { DRUG_INTERACTIONS_QD5948 } from "./bhyt-drug-interaction-data";
import { reviewP0Drug } from "./bhyt-p0-qualified-review";
import { GUIDELINE_2026_RULE_CODES, GUIDELINE_2026_RULE_GUIDE, runGuideline2026Checks } from "./bhyt-guideline-2026-rules";
import { matchDrugPayConditions } from "./bhyt-pay-conditions";
import { DRUG_TT20_ICD_EXCLUDE, DRUG_TT20_ICD_INCLUDE, DRUG_YDCT_ICD_INCLUDE } from "./bhyt-drug-tt20-icd.generated";

// Chuyên đề giám định BHYT Phụ lục 6 (xét nghiệm), Phụ lục 7 (thuốc), Phụ lục 8 (vật tư y tế): nhận diện theo TÊN dịch vụ/thuốc, không phụ thuộc mã nội bộ.
// Chỉ phần kiểm tra được bằng tên + số lượng + ngày + ICD của ca. Các chuyên đề cần kết quả xét nghiệm (albumin, creatinin...), hạng bệnh viện,
// danh mục thuốc/VTYT của cơ sở, hoặc tuổi người bệnh chưa làm ở đây (file xuất HIS hiện không có các cột đó).
// Là cảnh báo "cần đối chiếu hồ sơ", không tự kết luận xuất toán.
const re = (r: RegExp) => (k: string) => r.test(k);


export const LAB_DRUG_PAIRS: PairRule[] = [
  { id: "CBC_WITH_HEMATOGRAM", label: "Tổng phân tích tế bào máu cùng huyết đồ", todo: "Cùng ngày y lệnh giảm trừ huyết đồ khi đã thanh toán tổng phân tích tế bào máu.", a: re(/tong phan tich te bao mau/), b: re(/huyet do/), drop: "b", basis: "Chuyên đề xét nghiệm: huyết đồ nằm trong tổng phân tích tế bào máu" },
  { id: "CBC_WITH_MANUAL_PLATELET", label: "Tổng phân tích tế bào máu cùng số lượng tiểu cầu thủ công", todo: "Giảm trừ xét nghiệm số lượng và độ tập trung tiểu cầu thủ công khi đã tính tổng phân tích tế bào máu.", a: re(/tong phan tich te bao mau/), b: re(/so luong va do tap trung tieu cau|tieu cau.*thu cong/), drop: "b", basis: "Chuyên đề xét nghiệm: tiểu cầu đã có trong tổng phân tích tế bào máu" },
  { id: "RETICULOCYTE_WITH_HEMATOGRAM_MARROW", label: "Hồng cầu lưới cùng huyết đồ hoặc tủy đồ", todo: "Giảm trừ hồng cầu lưới khi làm đồng thời với huyết đồ/tủy đồ cùng ngày.", a: re(/huyet do|tuy do/), b: re(/hong cau luoi/), drop: "b", basis: "Chuyên đề xét nghiệm: hồng cầu lưới đã nằm trong huyết đồ/tủy đồ" },
  { id: "BACTERIAL_CULTURE_WITH_GRAM_STAIN", label: "Vi khuẩn nuôi cấy cùng vi khuẩn nhuộm soi", todo: "Giảm trừ vi khuẩn nhuộm soi ở người bệnh đã thực hiện vi khuẩn nuôi cấy cùng ngày.", a: re(/vi khuan nuoi cay/), b: re(/vi khuan nhuom soi/), drop: "b", basis: "Chuyên đề xét nghiệm: nhuộm soi nằm trong quy trình nuôi cấy" },
  { id: "IONIZED_CALCIUM_WITH_TOTAL_CALCIUM", label: "Calci ion hóa cùng calci toàn phần", todo: "Giảm trừ calci ion hóa khi làm cùng calci toàn phần và protein toàn phần (nội suy được).", a: re(/(dinh luong )?calci (toan phan|\[?mau)|^dinh luong calci mau/), b: re(/calci ion hoa/), drop: "b", basis: "Chuyên đề xét nghiệm: calci ion hóa nội suy từ xét nghiệm khác" },
  { id: "BLOOD_GAS_WITH_ELECTROLYTE_LACTATE", label: "Khí máu cùng điện giải đồ/lactat/calci ion hóa", todo: "Kiểm tra máy xét nghiệm: nếu máy khí máu trả đồng thời điện giải, lactat, calci ion thì chỉ giữ 01 chi phí.", a: re(/khi mau/), b: re(/dien giai do|lactat|calci ion hoa/), drop: "b", basis: "Chuyên đề xét nghiệm: máy khí máu có sẵn chức năng điện giải, lactat, calci ion hóa" },
  { id: "DENGUE_NS1_WITH_IGM_IGG", label: "Dengue NS1Ag cùng IgM/IgG thực hiện đồng thời", todo: "Giảm trừ 01 trong 02 xét nghiệm theo giai đoạn bệnh (kháng thể IgM/IgG xuất hiện từ ngày thứ 5).", a: re(/dengue.*ns1/), b: re(/dengue.*(igm|igg)/), drop: "cheaper", basis: "Chuyên đề xét nghiệm: NS1 và IgM/IgG không cần làm đồng thời; QĐ 3848/QĐ-BYT ngày 08/12/2026 (Hướng dẫn chẩn đoán, điều trị SXHD) mục 2.1.2.2 trang 14: NS1 từ ngày 1 đến ngày 7 (ưu tiên 5 ngày đầu), IgM/IgG từ ngày thứ 5 nếu NS1 âm tính" },
  { id: "CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR", label: "Chlamydia test nhanh cùng nhuộm soi viêm âm đạo", todo: "Giảm trừ Chlamydia test nhanh khi thanh toán đồng thời với nhuộm soi viêm âm đạo.", a: re(/nhuom soi.*(dich )?am dao|soi tuoi dich am dao|nhuom soi.*huyet trang/), b: re(/chlamydia.*test nhanh/), drop: "b", basis: "Chuyên đề xét nghiệm: Chlamydia test nhanh làm đồng thời với nhuộm soi viêm âm đạo" },
  { id: "HP_RAPID_WITH_STOMACH_ENDOSCOPY", label: "H. pylori Ag test nhanh cùng nội soi dạ dày/tá tràng", todo: "Giảm trừ H. pylori Ag test nhanh làm đồng thời với nội soi dạ dày hoặc tá tràng.", a: re(/noi soi.*(da day|ta trang|thuc quan.*da day.*ta trang)/), b: re(/(helicobacter pylori|h\.? pylori).*ag.*test nhanh/), drop: "b", basis: "Chuyên đề xét nghiệm: nội soi dạ dày có sinh thiết đã bao gồm test chẩn đoán H. pylori" },
  { id: "HP_GIEMSA_WITH_STOMACH_BIOPSY", label: "Nhuộm Giemsa phát hiện H. pylori cùng nội soi dạ dày có sinh thiết", todo: "Giảm trừ nhuộm Giemsa trên mảnh cắt mô phát hiện H. pylori khi làm cùng nội soi dạ dày có sinh thiết.", a: (k) => /noi soi.*(da day|thuc quan.*da day.*ta trang).*sinh thiet/.test(k) && !/khong (can )?sinh thiet/.test(k), b: re(/nhuom giemsa.*(hp|helicobacter)/), drop: "b", basis: "Chuyên đề xét nghiệm: quy trình nội soi dạ dày có sinh thiết đã bao gồm chẩn đoán H. pylori" },
  { id: "OXYGEN_WITH_VENTILATOR", label: "Oxy cùng thở máy", todo: "Giảm trừ oxy khi thanh toán đồng thời trong ngày y lệnh với thở máy/thông khí nhân tạo.", a: re(/tho may|thong khi nhan tao/), b: re(/^oxy\b|^khi oxy|oxy long|oxy y te/), drop: "b", basis: "VBHN 17/VBHN-BYT Điều 4a khoản 1 điểm b (ảnh trang 7): khí oxy, dây/mask thở oxy thanh toán riêng theo thực tế, TRỪ trường hợp người bệnh được chỉ định thở máy" },
  { id: "ANESTHETIC_IN_SURGERY_PRICE", label: "Thuốc tê/mê tính riêng cùng ngày phẫu thuật, thủ thuật", todo: "Thuốc tê, mê hoặc oxy đã bao gồm trong cơ cấu giá phẫu thuật, thủ thuật; giảm trừ nếu tính riêng cùng ngày y lệnh.", a: re(/^(phau thuat|thu thuat|cat |mo |khau |noi soi can thiep|nho rang)/), b: re(/^(lidocain|bupivacain|ropivacain|propofol|ketamin|sevofluran|isofluran|desfluran|procain|levobupivacain|mepivacain|articain|thuoc te|thuoc me)/), drop: "b", basis: "VBHN 17/VBHN-BYT Điều 4đ khoản 11 (ảnh trang 14–15): giá phẫu thuật đã gồm chi phí gây mê hoặc gây tê (TRỪ chuyên khoa Mắt, gây mê tính riêng); giá thủ thuật gồm thuốc gây tê, an thần tiền mê nhưng CHƯA gồm gây mê" },
  { id: "ANTICOAGULANT_IN_DIALYSIS", label: "Thuốc chống đông tính riêng cùng thận nhân tạo", todo: "Thuốc chống đông đã bao gồm trong cơ cấu kỹ thuật thận nhân tạo; giảm trừ nếu tính riêng.", a: re(/than nhan tao|loc mau chu ky|^hdf|loc mau lien tuc/), b: re(/^heparin|^enoxaparin|^natri citrat|^nadroparin/), drop: "b", basis: "QĐ 2482/QĐ-BYT: thuốc chống đông trong cơ cấu thận nhân tạo (chuyên đề thuốc)" },
  { id: "OXYTOCIN_IN_DELIVERY", label: "Thuốc co hồi tử cung (oxytocin, carbetocin) tính riêng cùng đỡ đẻ/mổ lấy thai", todo: "Oxytocin là thuốc trong cơ cấu phẫu thuật, thủ thuật đẻ; đối chiếu hồ sơ nếu thuốc co hồi tử cung (oxytocin, syntocinon, carbetocin, duratocin) được tính riêng cùng ngày y lệnh.", a: re(/(do de|mo lay thai)/), b: re(/(oxytocin|syntocinon|carbetocin|duratocin)/), drop: "b", basis: "Khoản 4 Điều 3 TT 30/2018/TT-BYT: oxytocin trong cơ cấu giá đẻ (chuyên đề thuốc)" },
  { id: "VITAMIN_K1_IN_DELIVERY", label: "Vitamin K1 cùng đẻ thường/mổ lấy thai", todo: "Giảm trừ vitamin K1 khi thanh toán đồng thời trong đẻ thường, mổ lấy thai.", a: re(/do de|lay thai|phau thuat de|mo de/), b: re(/vitamin k1|phytomenadion|phytonadion/), drop: "b", basis: "Chuyên đề thuốc: vitamin K1 trong đẻ thường, mổ lấy thai" },
  { id: "MRI_CONTRAST_IN_PRICE", label: "Thuốc cản quang từ tính tính riêng cùng chụp cộng hưởng từ có thuốc", todo: "Thuốc cản quang đã nằm trong cơ cấu giá chụp MRI có thuốc cản quang; giảm trừ nếu tính riêng.", a: re(/chup cong huong tu.*(thuoc|tuong phan|can quang)/), b: re(/gadol|dotarem|magnevist|gadovist|clariscan|omniscan|multihance|primovist|prohance/), drop: "b", basis: "Chuyên đề thuốc: thuốc cản quang trong cơ cấu giá chụp MRI có thuốc" },
  { id: "XPERT_CARTRIDGE_IN_PRICE", label: "Cartridge tính riêng cùng xét nghiệm Xpert MTB/RIF", todo: "Cartridge nằm trong cơ cấu giá xét nghiệm Mycobacterium tuberculosis định danh và kháng RMP (Xpert); giảm trừ cartridge tính riêng cùng ngày y lệnh. Nếu cartridge do chương trình/viện trợ cấp thì đối chiếu nguồn cấp.", a: re(/mycobacterium tuberculosis.*(khang rmp|khang rifampicin|xpert)|xpert.*(mtb|mycobacterium)/), b: re(/^(cartridge|cartrige)\b/), drop: "b", basis: "Chuyên đề XN.CC.0001 (6.68): cartridge trong cơ cấu giá xét nghiệm Xpert; văn bản gốc CHƯA đối chiếu trong QARICA" },
  { id: "INJECTION_SUPPLIES_WITH_INJECTION_SERVICE", label: "VTYT tiêm truyền tính riêng cùng dịch vụ tiêm/truyền", todo: "Kim tiêm, bơm tiêm, dây truyền, kim luồn đã nằm trong giá dịch vụ tiêm/truyền; giảm trừ VTYT tính riêng cùng ngày y lệnh (nội trú).", a: re(/^(tiem|truyen)( |$)|^tiem truyen/), b: re(/^(bom tiem|kim tiem|day truyen|bo day truyen|kim luon|kim can|bom nhua)/), drop: "b", basis: "Chuyên đề VTYT (chưa có văn bản gốc làm căn cứ); LƯU Ý VBHN 17/VBHN-BYT Điều 4a khoản 1 điểm b (ảnh trang 7) quy định bơm tiêm, kim tiêm, dây truyền dịch… chưa tính trong giá ngày giường được thanh toán theo thực tế — chỉ giảm trừ khi văn bản phê duyệt giá của dịch vụ tiêm/truyền ghi đã gồm VTYT (chưa đọc)" },
];

/**
 * Điều kiện phụ theo văn bản gốc cho cặp (a, b) — VBHN 17 Điều 4đ khoản 11: phẫu thuật chuyên khoa Mắt tính gây mê/gây tê riêng (không giảm trừ);
 * giá thủ thuật chỉ gồm thuốc gây tê/an thần tiền mê, chưa gồm gây mê → thuốc gây mê cùng thủ thuật không bị giảm trừ.
 */
/** 3 cặp sửa theo bộ quy tắc v2.1 (kỳ 2027): so cùng ngày theo ngày y lệnh NGAY_YL như đặc tả. */
const LAB_V21_ORDER_DAY = new Set(["HP_GIEMSA_WITH_STOMACH_BIOPSY", "HP_RAPID_WITH_STOMACH_ENDOSCOPY", "OXYTOCIN_IN_DELIVERY"]);
const EYE_PROCEDURE = /phaco|thuy tinh the|giac mac|ket mac|vong mac|glocom|nhan cau|\bnhan khoa\b|\bmong mat\b|\bleo mat\b|\bchap\b|\bmi mat\b|duong le|\b(phau thuat|thu thuat) mat\b/;
const GENERAL_ANESTHETIC = /^(propofol|ketamin|sevofluran|isofluran|desfluran|thuoc me)/;
const PAIR_EXTRA: Record<string, (ka: string, kb: string) => boolean> = {
  ANESTHETIC_IN_SURGERY_PRICE: (ka, kb) => !EYE_PROCEDURE.test(ka) && !(/^(thu thuat|noi soi can thiep|nho rang)/.test(ka) && GENERAL_ANESTHETIC.test(kb)),
};
/** Mức rủi ro riêng: cặp có văn bản gốc mâu thuẫn một phần hạ xuống LOW. */
const PAIR_RISK: Record<string, FindingDraft["risk_level"]> = { INJECTION_SUPPLIES_WITH_INJECTION_SERVICE: "LOW" };

// ---------- Khoảng cách giữa hai lần ----------
const icdListOf = (l: ReviewLine) => (l.icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
const hasIcd = (codes: string[], pats: string[]) => codes.some((c) => pats.some((p) => icdMatches(c, p)));
const CHRONIC = ["E10~E14", "I10~I15"];
const RENAL = ["N00~N29"];
const DIALYSIS = ["N18.5", "Z49", "Z99.2"];
const LIVER_CA = ["C22"];
const DM2_ICD = ["E11"];
const HEART_FAILURE = ["I50", "I11.0", "I13.0", "I13.2"];

type Interval = { id: string; label: string; days: number | ((codes: string[]) => number); /** Khoảng cách tối thiểu mới so (vd các ngày tiêm của cùng một đợt); không đặt = 1 ngày. */ minGap?: number; test: (k: string, codes: string[]) => boolean; basis: string; across?: "patient" | "case"; /** Bên (mắt phải/trái) của dòng; null = không xác định được. Hai dòng khác bên đã biết thì không so khoảng cách. */ side?: (k: string) => "R" | "L" | null };
/** Bên mắt từ tên dịch vụ/thuốc đã chuẩn hóa (không dấu, chữ thường). XML3 không có trường riêng nên chỉ nhận khi tên ghi rõ. */
export const eyeSide = (k: string): "R" | "L" | null => { const r = /(mat phai|\(p\)|\bod\b|\bphai\b)/.test(k), l = /(mat trai|\(t\)|\bos\b|\btrai\b)/.test(k); return r && !l ? "R" : l && !r ? "L" : null; };
const INTERVALS: Interval[] = [
  { id: "LIPID_PANEL_60D", label: "Bộ mỡ máu làm lại dưới 60 ngày", days: 60, test: (k) => /(cholesterol toan phan|triglycerid|hdl|ldl)/.test(k), basis: "QĐ 3879/QĐ-BYT: điều trị rối loạn lipid bằng lối sống sau 2–3 tháng (chuyên đề xét nghiệm). Người bệnh ĐTĐ típ 2: QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 18 ghi lipid máu 1–3 tháng/lần, tùy tình trạng — khoảng từ 30 ngày có căn cứ chuyên môn để giải trình" },
  { id: "CBC_180D_CHRONIC", label: "Tổng phân tích tế bào máu ở người bệnh ĐTĐ/THA làm lại dưới 180 ngày", days: 180, test: (k, c) => /^tong phan tich te bao mau/.test(k) && hasIcd(c, CHRONIC) && !hasIcd(c, DIALYSIS), basis: "Định mức thanh toán 6 tháng cho người bệnh ngoại trú ĐTĐ, THA (chuyên đề xét nghiệm). Người bệnh ĐTĐ típ 2: QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 18 ghi công thức máu 3–6 tháng, tùy tình trạng — khoảng từ 90 ngày có căn cứ chuyên môn để giải trình" },
  { id: "CREATININE_1Y_NO_KIDNEY", label: "Định lượng creatinin làm lại dưới 1 năm khi không có bệnh lý thận", days: 365, test: (k, c) => /dinh luong creatinin/.test(k) && !hasIcd(c, RENAL) && !hasIcd(c, CHRONIC), basis: "Chuyên đề xét nghiệm: giảm trừ khi làm dưới 01 năm mà không có bệnh lý thận" },
  { id: "HBV_VIRAL_LOAD_90D", label: "HBV tải lượng khoảng cách ngắn — rà mốc điều trị", days: 84, test: (k) => /hbv do tai luong/.test(k), basis: "VBHN 17 Danh mục 2 mục 87 (đọc ảnh trang 48): người bệnh được điều trị xét nghiệm lần đầu và tuần thứ 12, 24, 48 (mốc ngắn nhất hợp lệ = 12 tuần = 84 ngày); sau đó 24–48 tuần hoặc khi ALT tăng không rõ nguyên nhân/không tuân thủ điều trị (ngoại lệ cần hồ sơ). Ngưỡng 84 ngày là suy ra từ văn bản, không phải số ngày ghi trong văn bản" },
  { id: "HCV_VIRAL_LOAD_140D", label: "HCV tải lượng khoảng cách ngắn — rà mốc điều trị", days: 140, test: (k) => /hcv do tai luong/.test(k), basis: "VBHN 17 Danh mục 2 mục 88 (đọc ảnh trang 48–49): xét nghiệm lần đầu và tại tuần thứ 12 sau khi kết thúc điều trị; văn bản KHÔNG ghi số ngày — ngưỡng 140 ngày (≈ 8 tuần điều trị + 12 tuần) là mốc sàng lọc của QARICA, phác đồ/thời gian điều trị cần hồ sơ" },
  { id: "HBA1C_90D", label: "HbA1c khoảng cách ngắn — rà mục đích và ngoại lệ", days: (c) => (hasIcd(c, ["O24.4"]) ? 30 : 87), test: (k) => /hba1c/.test(k), basis: "VBHN 17 Danh mục 2 mục 84 (đọc ảnh trang 47–48): mốc 90 ±3 ngày; đái tháo đường thai kỳ có điều trị insulin: mỗi 30 ngày 01 lần (ca có O24.4 dùng ngưỡng 30 ngày vì file không chắc chứa y lệnh insulin); chẩn đoán xác định/phác đồ cần hồ sơ. QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 18 (ĐTĐ típ 2): HbA1c mỗi 90 ngày hoặc khi nhập viện không có thông số tham khảo của những lần khám trước" },
  { id: "AFP_90D_NO_LIVER_CA", label: "AFP làm lại dưới 90 ngày (dưới 30 ngày nếu có ung thư gan)", days: (c) => (hasIcd(c, LIVER_CA) ? 30 : 90), test: (k) => /dinh luong afp|afp/.test(k) && !/pivka/.test(k), basis: "Chuyên đề xét nghiệm: theo dõi AFP mỗi 3 tháng, 1 tháng ở bệnh nhân ung thư gan (chuyên đề dẫn QĐ 3129/QĐ-BYT và QĐ 2065/QĐ-BYT; QĐ 2065 đã được QĐ 2855/QĐ-BYT ngày 25/9/2024 thay thế)" },
  { id: "URIC_ACID_90D", label: "Acid uric làm lại dưới 90 ngày", days: 90, test: (k) => /acid uric/.test(k), basis: "Chuyên đề xét nghiệm: định mức 90 ngày với dữ liệu ngoại trú (trừ trường hợp đúng chỉ định)" },
  { id: "DIALYSIS_CBC_30D", label: "Tổng phân tích máu/ure ở người bệnh thận nhân tạo chu kỳ làm lại dưới 30 ngày", days: 30, test: (k, c) => /(tong phan tich te bao mau|ure mau|dinh luong ure)/.test(k) && hasIcd(c, DIALYSIS), basis: "Chuyên đề xét nghiệm người bệnh thận nhân tạo chu kỳ" },
  { id: "DIALYSIS_3M", label: "Xét nghiệm định kỳ 3 tháng ở người bệnh thận nhân tạo chu kỳ làm lại dưới 90 ngày", days: 90, test: (k, c) => /(sat huyet thanh|ferritin|\bpth\b|hormon can giap|dinh luong calci toan phan|dinh luong phospho|phosphat|dinh luong glucose|hba1c|hbsag|anti ?hcv|hcv ab|anti ?hiv|hiv ab|\bast\b|\balt\b|\bgot\b|\bgpt\b|\bggt\b)/.test(k) && !/test nhanh/.test(k) && hasIcd(c, DIALYSIS), basis: "Sổ tay chuyên đề giám định (hướng dẫn giám định, văn bản gốc chưa xác định): người bệnh thận nhân tạo chu kỳ làm các xét nghiệm sắt, chức năng gan, calci, phosphat, PTH, đường huyết, HbA1c, HBsAg, anti-HCV, anti-HIV tối thiểu 3 tháng/lần" },
  { id: "DIALYSIS_6M", label: "Xét nghiệm định kỳ 6 tháng ở người bệnh thận nhân tạo chu kỳ làm lại dưới 180 ngày", days: 180, test: (k, c) => /(cholesterol toan phan|triglycerid|\bhdl\b|\bldl\b|anti ?hbs|hbs ab)/.test(k) && hasIcd(c, DIALYSIS), basis: "Sổ tay chuyên đề giám định (hướng dẫn giám định, văn bản gốc chưa xác định): người bệnh thận nhân tạo chu kỳ làm lipid máu, anti-HBs tối thiểu 6 tháng/lần" },
  // QĐ 4031/QĐ-BYT ngày 25/12/2026 (ĐTĐ típ 2), Bảng 2.1 trang 18: tài liệu chuyên môn, không phải điều kiện thanh toán — chỉ sàng lọc, không tính tiền.
  { id: "DM_BNP_365D", label: "BNP/NT-proBNP ở người bệnh ĐTĐ típ 2 không suy tim làm lại dưới 1 năm", days: 365, test: (k, c) => /(\bbnp\b|pro ?bnp)/.test(k) && hasIcd(c, DM2_ICD) && !hasIcd(c, HEART_FAILURE), basis: "QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 18: BNP, Pro-BNP máu 12 tháng/lần, tùy tình trạng người bệnh (sàng lọc suy tim ở ĐTĐ típ 2: trang 43); ca có suy tim không xét. Tài liệu chuyên môn, không phải điều kiện thanh toán" },
  { id: "DM_DENTAL_EXAM_365D", label: "Khám Răng Hàm Mặt định kỳ ở người bệnh ĐTĐ típ 2 nhắc lại dưới 1 năm", days: 365, test: (k, c) => /^kham\b.*(rang ham mat|rang mieng|nha khoa|\brhm\b)/.test(k) && hasIcd(c, DM2_ICD) && !hasIcd(c, ["K00~K14", "S00~S09", "C00~C14", "D10", "D16.4", "D16.5", "B37.0", "R68.2", "T81", "Z46.3", "Z97.2"]), basis: "QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 19: khám RHM 1 năm/lần, tùy tình trạng người bệnh; hồ sơ có mã bệnh răng miệng, chấn thương hàm mặt, u vùng miệng không xét. Tài liệu chuyên môn, không phải điều kiện thanh toán" },
  { id: "DM_UACR_365D", label: "Albumin/protein niệu (uACR, PR/CR) ở người bệnh ĐTĐ típ 2 không bệnh thận làm lại dưới 1 năm", days: 365, test: (k, c) => /(albumin.*nieu|microalbumin|\buacr\b|protein.*nieu|ty (so|le) (albumin|protein).*creatinin)/.test(k) && !/24 ?h|24 gio/.test(k) && hasIcd(c, DM2_ICD) && !hasIcd(c, ["N00~N29", "E11.2", "I12", "I13", "O"]), basis: "QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 18: albumin niệu và creatinin niệu (uACR; không có thì protein niệu, PR/CR) xét nghiệm lần khám đầu, làm lại mỗi năm hoặc theo yêu cầu lâm sàng; ca có bệnh thận không xét. Tài liệu chuyên môn, không phải điều kiện thanh toán" },
  // QĐ 4035/QĐ-BYT ngày 25/12/2026 (YHCT tập IV), bài Viêm gân gấp ngón tay (ngón tay lò xo) trang 23.
  { id: "TRIGGER_FINGER_STEROID_90D", label: "Tiêm corticoid tại chỗ ngón tay lò xo nhắc lại dưới 3 tháng", days: 90, minGap: 14, test: (k, c) => /^tiem|phong be/.test(k) && /(bao gan|gan gap|ngon tay lo xo|ngon lo xo|canh khop|quanh khop|diem dau|phong be)/.test(k) && hasIcd(c, ["M65.3"]), basis: "QĐ 4035/QĐ-BYT ngày 25/12/2026 (YHCT tập IV), bài 2 Viêm gân gấp ngón tay, mục IV.2.1 trang 23: tiêm corticoid tại chỗ mỗi đợt cách nhau 3–6 tháng, mỗi năm không quá ba đợt. Các ngày tiêm cách nhau dưới 14 ngày coi là cùng một đợt (tiêm nhiều ngón). Tài liệu chuyên môn, không phải điều kiện thanh toán" },
  { id: "PALONOSETRON_7D", label: "Palonosetron lặp lại liều dưới 7 ngày", days: 7, test: (k) => /palonosetron/.test(k), basis: "Hướng dẫn sử dụng thuốc: không lặp lại liều trong vòng 7 ngày (chuyên đề thuốc)", across: "case" },
  { id: "RANIBIZUMAB_28D", label: "Lucentis/ranibizumab tiêm lại dưới 28 ngày", days: 28, test: (k) => /lucentis|ranibizumab/.test(k), basis: "Hướng dẫn sử dụng: khoảng cách hai liều tiêm cùng một mắt tối thiểu 4 tuần (chuyên đề thuốc)", across: "case", side: eyeSide },
];

/**
 * Dòng CÓ THỂ thuộc một quy tắc LAB_INTERVAL_* (theo tên dịch vụ, bỏ qua điều kiện ICD của ca). Máy chủ dùng để đưa dòng vào phân vùng theo người bệnh
 * (khoảng cách liên hồ sơ phải thấy mọi đợt của người bệnh dù các đợt nằm ở nhiều lô import). Tập hợp là cận trên: lấy hợp kết quả `test` qua các ngữ cảnh ICD đại diện.
 */
const INTERVAL_ICD_CTX: string[][] = [[], ["E11"], ["I10"], ["N18.5"], ["E11", "N18.5"], ["N10"], ["C22"], ["M65.3"]];
export const labIntervalMayApply = (name: string | null | undefined): boolean => {
  const k = normHeader(name ?? "");
  return !!k && (/procalcitonin/.test(k) || INTERVALS.some((i) => INTERVAL_ICD_CTX.some((c) => i.test(k, c))));
};

// ---------- Cần có bệnh/thuốc/dịch vụ đi kèm trong ca ----------
const TRANSFUSION_OR_SURGERY = /^phau thuat|truyen mau|che pham mau|khoi hong cau|huyet tuong tuoi|khoi tieu cau|mau toan phan|^cat |^mo |lay thai|do de/;
const ANTIBIOTIC = /(cef|penicil|amoxi|ampi|azithro|clarithro|erythro|levoflox|moxiflox|ciproflox|ofloxac|genta|amikac|tobramy|vanco|teicoplan|meropenem|imipenem|ertapenem|clinda|metronidazol|doxycyclin|colistin|piperacil|sulfamethoxazol|cotrimoxazol|fosfomycin|linezolid|tigecyclin|ceftri|cefuroxim|cefotax|ceftazid|cefepim|cefixim|cefaclor|cefadroxil|rifampicin|isoniazid|streptomycin)/;
/** Thuốc chống đông cần theo dõi đông máu (PT/INR với kháng vitamin K, APTT với heparin): theo lựa chọn của người dùng ngày 24/12/2026 (rung nhĩ dùng warfarin xét nghiệm PT/INR hàng tháng không phải sai chỉ định). */
const ANTICOAGULANT_MONITORED = /(warfarin|acenocoumarol|sintrom|coumadin|heparin|enoxaparin|lovenox|nadroparin|fraxiparin|dalteparin|fondaparinux|arixtra)/;
const ANTIFUNGAL = /(fluconazol|itraconazol|voriconazol|amphotericin|nystatin|caspofungin|ketoconazol|griseofulvin|terbinafin|miconazol|clotrimazol|micafungin|posaconazol)/;
const LIPID_DRUG = /(statin|fenofibrat|gemfibrozil|ezetimib|omega ?3|niacin|colestyramin)/;

type NeedRule = { /** true = quy tắc chỉ có hiệu lực theo TT 24/2025 (phiên bản + chuyển tiếp Điều 3 khoản 2). */ tt24?: boolean; id: string; label: string; todo: string; risk: FindingDraft["risk_level"]; test: (k: string) => boolean; satisfied: (ctx: { codes: string[]; names: string[]; line: ReviewLine }) => boolean; basis: string };
const anyName = (names: string[], r: RegExp) => names.some((n) => r.test(n));
/** Quy tắc cần ICD để xét chỉ định (thiếu ICD → không kết luận). Các quy tắc còn lại xét theo dịch vụ/thuốc đi kèm trong dữ liệu nhập. */
const ICD_NEED = new Set(["Y90_MICROSPHERE_NO_LIVER_CANCER", "AORTIC_ROOT_VALVE_NO_ROOT_DX", "PULMONARY_VALVE_CONDUIT_NO_DX", "CD25_NO_HLH_OR_TRANSPLANT", "C_DIFFICILE_NO_DIARRHEA", "COLONY_CULTURE_NO_DX", "LIPID_PANEL_NO_DISORDER", "HBSAG_HCV_RAPID_NO_LIVER_DISEASE", "COAGULATION_NO_SURGERY_TRANSFUSION", "TROPONIN_NO_CARDIAC", "PRO_GRP_NO_SCLC", "ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE", "PRO_BNP_NO_HEART_FAILURE", "BNP_NO_HEART_FAILURE_RENAL", "CKMB_NO_MYOCARDIAL_INJURY", "PIVKA_NO_LIVER_TUMOR", "COOMBS_NO_HEMOLYSIS", "SCC_NOT_CERVIX_LUNG_CANCER", "EEG_NO_NEURO_DX", "TEE_NO_CARDIAC_INDICATION", "BODY_PLETHYSMOGRAPHY_NO_DX", "HYPOTHERMIA_THERAPEUTIC", "BLADDER_PRESSURE_NEURO", "SPASTICITY_BOTULINUM_PHENOL", "CARDIAC_MRI_MYOCARDIUM", "CARDIAC_MRI_CONGENITAL", "CORONARY_MRI", "THALASSEMIA_GENE_TEST", "FACTOR_XIII_NO_COAG_DISORDER", "HER2_GENE_NO_CANCER", "BONE_MARROW_IHC_NO_HEMATOLOGIC_DX", "IMMUNOELECTROPHORESIS_NO_DX", "RESIN_HEMOPERFUSION_NO_POISONING", "PELVIC_FLOOR_TRAINING_NO_DX", "PICCO_NO_SHOCK", "DSA_VASCULAR_MALFORMATION_NO_DX", "EGD_WITH_HEART_FAILURE", "RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX", "CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX", "CORONARY_CT_NO_DX", "RF_ABLATION_NO_ARRHYTHMIA", "VIDEO_EEG_NO_EPILEPSY", "DSA_EPISTAXIS_NO_DX", "DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS", "BURN_BATH_NO_BURN_DX", "BOTULINUM_BLADDER_NO_DX", "HYPERBARIC_OXYGEN_NO_WOUND", "SWALLOW_TRAINING_NO_DX", "VORTEX_BATH_NO_SUDECK"]);
const NEED_RULES: NeedRule[] = [
  { id: "PRO_BNP_NO_HEART_FAILURE", label: "Pro-BNP khi không có chẩn đoán suy tim", todo: "TT 35/2016 (chỉ tiêu 83, danh mục 2): Pro-BNP để chẩn đoán, theo dõi suy tim. Đối chiếu mã bệnh chính/kèm theo; ánh xạ ICD là của QARICA, cần rà hồ sơ.", risk: "LOW",
    test: (k) => /(pro ?bnp|nt ?pro ?bnp)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I50", "I11.0", "I13.0", "I13.2"]), basis: "TT 35/2016/TT-BYT chỉ tiêu 83 danh mục 2 (theo chuyên đề tth XN.SC.0018; văn bản gốc chưa đối chiếu). Người bệnh ĐTĐ típ 2: QĐ 4031/QĐ-BYT ngày 25/12/2026 trang 43 khuyến cáo cân nhắc sàng lọc suy tim bằng BNP/pro-BNP/NT-proBNP, Bảng 2.1 trang 18 ghi 12 tháng/lần — dùng làm căn cứ chuyên môn khi giải trình (tài liệu chuyên môn không thay điều kiện thanh toán)" },
  { id: "BNP_NO_HEART_FAILURE_RENAL", label: "BNP khi không đồng thời có suy tim và suy thận", todo: "VBHN 17/VBHN-BYT Danh mục 1 mục 9 (trang 26): BNP chẩn đoán, theo dõi suy tim ở người bệnh suy thận thì thanh toán giá BNP; người bệnh không suy thận thì thanh toán theo giá Pro-BNP (không phải từ chối). Có suy tim nhưng không suy thận → chỉ điều chỉnh về giá Pro-BNP; không có suy tim → đối chiếu chỉ định. Hệ thống không tự tính chênh lệch; ánh xạ ICD là của QARICA.", risk: "LOW",
    test: (k) => /\bbnp\b/.test(k) && !/pro ?bnp/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I50", "I11.0", "I13.0", "I13.2"]) && hasIcd(codes, ["N17~N19"]), basis: "VBHN 17/VBHN-BYT Danh mục 1 mục 9 (hợp nhất TT 35/2016, sửa đổi TT 39/2024)" },
  { id: "CKMB_NO_MYOCARDIAL_INJURY", label: "CK-MB khi không có bệnh tim thiếu máu/cơ tim/đau ngực", todo: "Chuyên đề tth XN.SC.0002 (QĐ 320/QĐ-BYT là quy trình kỹ thuật, không phải điều kiện thanh toán): CK-MB tăng trong nhồi máu cơ tim cấp. Chỉ cảnh báo đối chiếu; chưa đủ căn cứ kết luận sai chỉ định.", risk: "LOW",
    test: (k) => /(ck ?mb|isozym mb)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I20~I25", "I30~I43", "I46", "I50", "R07", "T79.7"]), basis: "QĐ 320/QĐ-BYT (quy trình kỹ thuật hóa sinh) theo chuyên đề tth XN.SC.0002 — chưa phải điều kiện thanh toán" },
  { id: "PIVKA_NO_LIVER_TUMOR", label: "PIVKA khi không có khối u gan", todo: "TT 35/2016: PIVKA khi chẩn đoán hình ảnh phát hiện khối u gan và AFP < 400 ng/ml, hoặc đánh giá điều trị/theo dõi di căn, tái phát (chuyên đề tth XN.SC.0017). Hệ thống chỉ kiểm có chẩn đoán u gan; AFP và hình ảnh cần đối chiếu hồ sơ.", risk: "LOW",
    test: (k) => /pivka/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["C22", "D13.4", "D37.6", "K76.8"]), basis: "TT 35/2016/TT-BYT (theo chuyên đề tth XN.SC.0017; văn bản gốc chưa đối chiếu)" },
  { id: "COOMBS_NO_HEMOLYSIS", label: "Nghiệm pháp Coombs trực tiếp khi không có tan máu/bất đồng nhóm máu/phản ứng truyền máu", todo: "QĐ 2017/QĐ-BYT (quy trình kỹ thuật; chuyên đề tth XN.SC.0012): chỉ định thiếu máu tan máu tự miễn, tan máu sơ sinh do bất đồng nhóm máu mẹ–con, phản ứng tan máu do truyền máu. Ánh xạ ICD là của QARICA; TTĐT tạm không chạy chung.", risk: "LOW",
    test: (k) => /coombs/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["D55~D59", "P55", "P56", "T80.3", "D69.3"]) || anyName(names, /truyen mau|che pham mau|khoi hong cau/), basis: "QĐ 2017/QĐ-BYT (quy trình kỹ thuật) theo chuyên đề tth XN.SC.0012 — chưa phải điều kiện thanh toán" },
  { id: "LIPID_PANEL_NO_DISORDER", label: "Bộ mỡ máu khi không có rối loạn lipid máu và không dùng thuốc hạ mỡ máu", todo: "Đối chiếu hồ sơ: nếu không có chẩn đoán rối loạn lipid máu và không dùng thuốc mỡ máu thì giảm trừ.", risk: "LOW",
    test: (k) => /(cholesterol toan phan|triglycerid|hdl|ldl)/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["E78"]) || anyName(names, LIPID_DRUG), basis: "Chuyên đề xét nghiệm: không phù hợp chỉ định ở người bệnh không có chẩn đoán rối loạn lipid và không dùng thuốc mỡ máu. Người bệnh ĐTĐ típ 2: QĐ 4031/QĐ-BYT ngày 25/12/2026 Bảng 2.1 trang 18 ghi lipid máu làm từ lần khám đầu, 1–3 tháng/lần — dùng làm căn cứ chuyên môn khi giải trình (tài liệu chuyên môn không thay điều kiện thanh toán)" },
  { id: "HBSAG_HCV_RAPID_NO_LIVER_DISEASE", label: "HBsAg/HCV Ab test nhanh khi không có bệnh gan", todo: "Giảm trừ nếu hồ sơ không có bệnh gan hoặc chỉ định sàng lọc hợp lệ.", risk: "LOW",
    test: (k) => /(hbsag|hcv ab).*test nhanh|test nhanh.*(hbsag|hcv)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["B15~B19", "K70~K77", "C22", "Z22.5", "Z11.5", "O98.4", "Z20.5"]), basis: "Chuyên đề xét nghiệm: HBsAg/HCV Ab test nhanh sai chỉ định ở người bệnh không có bệnh gan" },
  { id: "CULTURE_BACTERIAL_NO_ANTIBIOTIC", label: "Nuôi cấy vi khuẩn nhưng ca không dùng kháng sinh", todo: "Đối chiếu hồ sơ: nuôi cấy không nhằm mục đích điều trị thì giảm trừ.", risk: "MEDIUM",
    test: (k) => /vi khuan nuoi cay|nuoi cay.*vi khuan|nuoi cay va dinh danh|cay mau|cay dich/.test(k) && !/vi nam|lao|mycobacter/.test(k), satisfied: ({ names }) => anyName(names, ANTIBIOTIC), basis: "Chuyên đề xét nghiệm: nuôi cấy vi khuẩn không nhằm mục đích điều trị (không dùng kháng sinh)" },
  { id: "CULTURE_FUNGAL_NO_ANTIFUNGAL", label: "Nuôi cấy vi nấm nhưng ca không dùng thuốc kháng nấm", todo: "Đối chiếu hồ sơ: nuôi cấy không nhằm mục đích điều trị thì giảm trừ.", risk: "MEDIUM",
    test: (k) => /vi nam nuoi cay|nuoi cay.*vi nam/.test(k), satisfied: ({ names }) => anyName(names, ANTIFUNGAL), basis: "Chuyên đề xét nghiệm: nuôi cấy vi nấm không nhằm mục đích điều trị (không dùng kháng nấm)" },
  { id: "ABO_RH_NO_SURGERY_TRANSFUSION", label: "Định nhóm máu ABO, Rh khi không phẫu thuật và không truyền máu", todo: "Giảm trừ nếu đợt điều trị không có phẫu thuật, không truyền máu.", risk: "LOW",
    test: (k) => /dinh nhom mau.*(abo|rh)|dinh nhom mau he abo/.test(k), satisfied: ({ names }) => anyName(names, TRANSFUSION_OR_SURGERY), basis: "Chuyên đề xét nghiệm: định nhóm máu ở người bệnh không truyền máu, không phẫu thuật trong cùng đợt" },
  { id: "COAGULATION_NO_SURGERY_TRANSFUSION", label: "Đông máu cơ bản khi không phẫu thuật/truyền máu", todo: "Giảm trừ sai chỉ định nếu không truyền máu, không phẫu thuật nặng, không bệnh đông máu và không dùng thuốc chống đông cần theo dõi (warfarin, acenocoumarol, heparin).", risk: "LOW",
    test: (k) => /(thoi gian prothrombin|thoi gian thromboplastin|thoi gian thrombin|fibrinogen|^dong mau co ban)/.test(k), satisfied: ({ codes, names }) => anyName(names, TRANSFUSION_OR_SURGERY) || anyName(names, ANTICOAGULANT_MONITORED) || hasIcd(codes, ["D65~D69", "K72", "K74", "R57", "A40", "A41", "K85", "O1", "O4", "P95", "I26", "I63", "I21", "T81"]), basis: "Chuyên đề xét nghiệm: đông máu cơ bản sai chỉ định ở người bệnh không truyền máu, không có phẫu thuật nặng" },
  { id: "SCC_NOT_CERVIX_LUNG_CANCER", label: "SCC — đối chiếu ung thư biểu mô tế bào vảy và mục đích xét nghiệm", todo: "TT39/2024 Danh mục 2 mục 100: theo dõi đáp ứng, tái phát hoặc di căn xa ở ung thư biểu mô vảy thuộc các vị trí được quy định. ICD vị trí chỉ là chỉ báo; kiểm tra mô bệnh học, mục đích, thời điểm áp dụng và hồ sơ. Không xác định tiền.", risk: "LOW",
    test: (k) => /(\bscc\b|squamous cell carcinoma)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["C00~C14", "C15", "C30~C32", "C34", "C44", "C51", "C53", "C60", "D06", "Z08", "Z85"]), basis: "TT39/2024 phụ lục DM2 STT sửa đổi 45, mục 100 TT35; đối chiếu trang 21 phụ lục và VBHN17 trang 50; ICD là ánh xạ sàng lọc, không chứng minh mô học" },
  { id: "FROZEN_SECTION_NO_SURGERY", label: "Sinh thiết tức thì (cắt lạnh) khi không có phẫu thuật cùng ca", todo: "QĐ 3338/QĐ-BYT, QĐ 5199/QĐ-BYT (nguồn 3 STT 129): sinh thiết cắt lạnh chỉ trong lúc mổ; từ chối thanh toán nếu bệnh nhân không phẫu thuật hoặc thủ thuật không có sinh thiết tức thì trong quy trình. QARICA chỉ kiểm có dòng phẫu thuật/thủ thuật cùng ca.", risk: "MEDIUM",
    test: (k) => /(sinh thiet tuc thi|cat lanh)/.test(k), satisfied: ({ names }) => anyName(names, TRANSFUSION_OR_SURGERY), basis: "QĐ 3338/QĐ-BYT, QĐ 5199/QĐ-BYT (nguồn 3 STT 129; văn bản gốc chưa đối chiếu trực tiếp)" },
  { id: "EEG_NO_NEURO_DX", label: "Ghi điện não đồ khi không có chẩn đoán động kinh/tổn thương não", todo: "QĐ 3154/QĐ-BYT (nguồn 3 STT 140): chỉ định động kinh, nghi ngờ tổn thương não, chẩn đoán chết não. QARICA chỉ kiểm ICD thần kinh/chấn thương sọ não; 'nghi ngờ' không có trong ICD nên cảnh báo chỉ mức thấp.", risk: "LOW",
    test: (k) => /dien nao do/.test(k) && !/video/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["G40", "G41", "G93", "G92", "I60~I69", "S06", "R56", "R40", "R55", "G45", "G00~G09", "C70~C72", "D32", "D33", "R51", "R42", "F03", "G30"]), basis: "QĐ 3154/QĐ-BYT (nguồn 3 STT 140; quy trình kỹ thuật, không chắc là điều kiện thanh toán)" },
  { id: "HYPOTHERMIA_THERAPEUTIC", label: "Hạ thân nhiệt chỉ huy khi không có ICD ngừng tuần hoàn/tăng thân nhiệt ác tính/bệnh não thiếu oxy", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /ha than nhiet chi huy/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I46", "T88.3", "G93.1", "P91.6"]), basis: "VBHN 17 Danh mục 2 mục 2 (đọc ảnh trang 31; bổ sung P91.6 bệnh não thiếu oxy–thiếu máu cục bộ ở trẻ sơ sinh theo nhánh c); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần khoa/QLCL xác nhận" },
  { id: "BLADDER_PRESSURE_NEURO", label: "Đo áp lực bàng quang khi không có ICD tổn thương tủy sống/não/nứt đốt sống", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /do ap luc bang quang bang (cot thuoc nuoc|may nieu dong hoc)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["S14", "S24", "S34", "G04", "G05", "G12.2", "D33.4", "C72.0", "I60~I69", "S06", "G35", "C71", "D33.0", "D33.1", "D33.2", "Q05", "N31", "T90.5", "T91.3"]), basis: "TT 35/2016/TT-BYT (DVKT có điều kiện: Đo áp lực bàng quang); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận" },
  { id: "SPASTICITY_BOTULINUM_PHENOL", label: "Botulinum/Phenol điều trị co cứng cơ khi không có ICD nguyên nhân theo văn bản", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /(tiem botulinum.*diem van dong|phong be than kinh bang phenol)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I60~I69", "G35", "S06", "S14", "S24", "S34", "G04", "G05", "G12.2", "D33.4", "G80", "G81", "G82", "G83", "T90.5", "T91.3", "G24.5"]), basis: "TT 39/2024/TT-BYT và TT 35/2016/TT-BYT (DVKT có điều kiện: tiêm Botulinum vào điểm vận động; phong bế thần kinh bằng Phenol); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận" },
  { id: "CARDIAC_MRI_MYOCARDIUM", label: "Cộng hưởng từ cơ tim khi không có ICD bệnh cơ tim/viêm cơ tim/nhồi máu cơ tim", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /cong huong tu (benh ly co tim|tim danh gia khuech tan suc cang)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I21", "I22", "I25", "I40", "I41", "I42", "I43", "I51.4"]), basis: "TT 35/2016/TT-BYT (DVKT có điều kiện: CHT bệnh lý cơ tim; CHT tim đánh giá khuếch tán sức căng); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận" },
  { id: "CARDIAC_MRI_CONGENITAL", label: "Cộng hưởng từ tim tim bẩm sinh khi không có ICD bệnh tim bẩm sinh", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /cong huong tu tim danh gia cac benh ly tim bam sinh/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["Q20~Q28"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: CHT tim đánh giá bệnh lý tim bẩm sinh); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận" },
  { id: "CORONARY_MRI", label: "Cộng hưởng từ động mạch vành khi không có ICD Kawasaki/bất thường mạch vành/tim bẩm sinh", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /cong huong tu dong mach vanh/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["M30.3", "I25.4", "Q20~Q26"]), basis: "VBHN 17/VBHN-BYT Danh mục 2 mục 64 (trang 43): phình động mạch vành (Kawasaki), tim bẩm sinh đánh giá trước phẫu thuật, bất thường giải phẫu động mạch vành. Đã thu hẹp: bỏ I25 (bệnh tim thiếu máu cục bộ mạn nói chung), giữ I25.4 (phình động mạch vành), M30.3 (Kawasaki), Q20–Q26 (tim và mạch lớn bẩm sinh). Ánh xạ ICD là của QARICA" },
  { id: "THALASSEMIA_GENE_TEST", label: "Xét nghiệm gen Thalassemia khi không có ICD Thalassemia", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /(gen.*thalassemia|thalassemia.*(gen|pcr))/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["D56"]), basis: "TT 35/2016/TT-BYT (DVKT có điều kiện: gen Thalassemia, PCR); nghi ngờ bệnh chưa có ICD xác định nên chỉ đối chiếu, cần hồ sơ" },
  { id: "FACTOR_XIII_NO_COAG_DISORDER", label: "Định lượng yếu tố XIII khi không có ICD rối loạn đông máu", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /yeu to xiii/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["D68.2", "D68.4"]), basis: "VBHN 17/VBHN-BYT Danh mục 2 mục 71 (trang 44): rối loạn đông máu do thiếu yếu tố XIII. Đã thu hẹp D68 → D68.2 (thiếu yếu tố đông máu di truyền khác) và D68.4 (thiếu yếu tố đông máu mắc phải). Ánh xạ ICD là của QARICA" },
  { id: "HER2_GENE_NO_CANCER", label: "Đột biến gen Her2 khi không có ICD ung thư vú/dạ dày/phổi", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /dot bien gen her ?2/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["C50", "C16", "C34"]), basis: "VBHN 17/VBHN-BYT Danh mục 2 mục 96 (trang 49): ung thư vú, dạ dày hoặc phổi không tế bào nhỏ. Mã C34 gồm cả ung thư phổi tế bào nhỏ, ICD không tách được; cần đối chiếu mô bệnh học" },
  { id: "BONE_MARROW_IHC_NO_HEMATOLOGIC_DX", label: "Hóa mô miễn dịch tủy xương khi không có ICD bệnh huyết học ác tính/di căn tủy", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /hoa mo mien dich tuy xuong/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["C81~C96", "D45", "D46", "D47", "C79.5"]), basis: "TT 35/2016/TT-BYT (DVKT có điều kiện: hóa mô miễn dịch tủy xương); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận" },
  { id: "IMMUNOELECTROPHORESIS_NO_DX", label: "Điện di miễn dịch huyết thanh khi không có ICD tăng gamma globulin/bệnh đơn dòng", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /dien di mien dich huyet thanh/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["D89.0", "D89.2", "C88", "C90", "D47.2"]), basis: "Đã thu hẹp D89 → D89.0 (tăng gamma globulin đa dòng) và D89.2 (tăng gamma globulin máu, không đặc hiệu). VBHN 17 Danh mục 2 mục 67 (đọc ảnh trang 44: a) tăng gamma globulin máu; b) bệnh lý đơn dòng globulin miễn dịch; đã bỏ D80 vì là suy giảm miễn dịch/giảm gamma globulin, không phải “tăng”) (DVKT có điều kiện: điện di miễn dịch huyết thanh); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận" },
  { id: "RESIN_HEMOPERFUSION_NO_POISONING", label: "Lọc máu hấp phụ resin khi không có ICD ngộ độc", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /loc mau hap phu bang qua loc resin/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["T36~T65"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: lọc máu hấp phụ bằng quả lọc resin); ánh xạ ICD (chương ngộ độc T36–T65) do QARICA suy, cần xác nhận" },
  { id: "PELVIC_FLOOR_TRAINING_NO_DX", label: "Tập mạnh cơ đáy chậu khi không có ICD sa sinh dục/tiểu-đại tiện không tự chủ", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /tap manh co day chau/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["N81", "N39.3", "N39.4", "R32", "R15", "G83.4"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: tập mạnh cơ đáy chậu); điều kiện sau phẫu thuật/xạ trị cần hồ sơ, ICD chỉ là chỉ báo" },
  { id: "PICCO_NO_SHOCK", label: "Thăm dò huyết động PiCCO khi không có ICD sốc", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /\bpicco\b/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["R57", "R65.2", "T78.2", "T79.4", "T81.1", "O75.1"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: PiCCO — sốc không đáp ứng truyền dịch); chỉ các mã SỐC (R57, R65.2, T78.2, T79.4, T81.1, O75.1) được xem là chỉ báo; nhiễm khuẩn huyết (A40/A41) hoặc SIRS (R65.1) KHÔNG đồng nghĩa sốc nên không đủ; điều kiện đáp ứng dịch cần hồ sơ" },
  { id: "DSA_VASCULAR_MALFORMATION_NO_DX", label: "Bơm tắc/tiêm mạch qua da DSA khi không có ICD dị dạng mạch/u máu", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /(bom tac mach truc tiep qua da|tiem truc tiep qua da).*so hoa xoa nen/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["Q25~Q28", "D18", "I77.0", "I86"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: điều trị bơm tắc/tiêm trực tiếp qua da số hóa xóa nền); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận" },
  { id: "TEE_NO_CARDIAC_INDICATION", label: "Siêu âm tim qua thực quản khi không có ICD/dịch vụ tim mạch phù hợp", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /sieu am tim qua thuc quan/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["I51.3","I23.6","I71.0","Q20~Q28","Z95.2","Z95.3","Z95.4","I33","I34","I35","I36","I37","I38","I39","I05~I08","I42","I48","I63"]) || anyName(names, /phau thuat tim|can thiep tim mach|phau thuat.*(van tim|bac cau|cau noi)|dat stent.*vanh|thay van|ghep tim|tim mach/), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: siêu âm tim qua thực quản); ánh xạ ICD do QARICA suy từ tên bệnh; chỉ định 'theo dõi trong mổ tim, hồi sức' cần hồ sơ" },
  { id: "BODY_PLETHYSMOGRAPHY_NO_DX", label: "Đo biến đổi thể tích toàn thân khi không có ICD thần kinh/mô liên kết-phổi kẽ/COPD, giãn phế quản", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /body plethysmography|bien doi the tich toan than/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["G61.0","G70","G04","M05","M32","M34","J84","J40~J47","J70","M40~M43"]) || anyName(names, /phau thuat.*(long nguc|phoi)|cat (thuy |phan )?phoi|ghep phoi|(long nguc|phoi).*phau thuat/), basis: "VBHN 17/VBHN-BYT Danh mục 2 mục 11 (đọc ảnh trang 33): a) Guillain-Barré/nhược cơ/viêm tủy lan lên; b) Lupus, xơ cứng bì, viêm khớp dạng thấp có tổn thương phổi kẽ; c) COPD, hen, giãn phế quản, xơ phổi; d) tổn thương phổi/xơ phổi do xạ trị, thuốc; đ) đánh giá chức năng hô hấp trước/sau phẫu thuật ngực, cắt/ghép phổi; e) biến dạng thành ngực, cột sống. Ánh xạ ICD do QARICA suy từ tên bệnh (chưa xác nhận); mục đ nhận qua tên dịch vụ phẫu thuật cùng ca" },
  { id: "CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX", label: "Chụp động mạch vành khi không có ICD bệnh mạch vành/đau ngực/ngừng tuần hoàn", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /^chup dong mach vanh/.test(k) && !/(cat lop|cong huong)/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["I20~I25", "I46", "R07", "Z95.1", "Z95.5", "I50", "I47", "I49.0", "Q24.5"]) || anyName(names, /phau thuat (tim|mach mau lon|bac cau|thay van)|bac cau (dong )?mach vanh|thay van tim|ghep (tang|than|gan|tim|phoi)/), basis: "VBHN 17 Danh mục 2 mục 66 (đọc ảnh trang 43–44: a–l gồm NMCT, đau thắt ngực, ngừng tuần hoàn, đau ngực tái phát sau can thiệp/CABG, suy tim không rõ nguyên nhân, rối loạn nhịp nguy hiểm, chỉ định phẫu thuật tim/mạch máu lớn hoặc ghép tạng, dị tật bẩm sinh mạch vành); mã I50/I47/I49.0/Q24.5 và nhánh phẫu thuật/ghép nhận qua tên dịch vụ là chỉ báo của QARICA; ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "CORONARY_CT_NO_DX", label: "Chụp cắt lớp vi tính động mạch vành khi không có ICD bệnh mạch vành/đau ngực", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /(cat lop vi tinh|clvt|\\bct\\b).*dong mach vanh/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I20~I25", "R07", "Z95.1", "Z95.5", "Q24.5"]), basis: "VBHN 17 Danh mục 2 mục 53 (đọc ảnh trang 41; nhánh c đánh giá bất thường giải phẫu ĐMV nhận qua Q24.5) (DVKT có điều kiện: CLVT động mạch vành — nghi bệnh mạch vành, đau ngực sau CABG/stent); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "RF_ABLATION_NO_ARRHYTHMIA", label: "Điều trị rối loạn nhịp bằng sóng cao tần khi không có ICD rối loạn nhịp", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /roi loan nhip.*song cao tan|song cao tan.*roi loan nhip/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I44~I49"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: điều trị rối loạn nhịp phức tạp bằng sóng cao tần — nhịp nhanh nhĩ/cuồng nhĩ/nhịp nhanh thất; điều kiện thất bại sóng cao tần thông thường cần hồ sơ); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "VIDEO_EEG_NO_EPILEPSY", label: "Điện não đồ video khi không có ICD động kinh", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /dien nao do video|video eeg/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["G40", "G41", "R56", "R55"]), basis: "TT 39/2024/TT-BYT, VBHN 17 Danh mục 2 (điện não đồ video: động kinh lần đầu/kháng thuốc/EEG không rõ; nghi động kinh do cơn co giật, cơn rối loạn tâm thần, rối loạn thần kinh thực vật hoặc mất ý thức mà EEG thường không thấy sóng động kinh; chuẩn bị phẫu thuật động kinh) — đã bổ sung R55 (mất ý thức); cơn rối loạn tâm thần/thần kinh thực vật không có ICD tương ứng chắc chắn nên vẫn cần đối chiếu bệnh án; ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "DSA_EPISTAXIS_NO_DX", label: "Chụp và nút mạch điều trị chảy máu mũi khi không có ICD chảy máu mũi/u vòm", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /nut mach.*chay mau mui|chay mau mui.*nut mach/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["R04.0", "S02.2", "S09", "I72", "D10.6", "D35.2", "C11"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: chụp và nút mạch điều trị chảy máu mũi số hóa xóa nền — sau chấn thương/giả phình/u vòm họng chảy máu không kiểm soát được); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS", label: "Đặt nội khí quản 2 nòng khi không có ho máu, phẫu thuật lồng ngực, rửa phổi toàn bộ hoặc nội soi màng phổi", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /dat noi khi quan 2 nong/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["R04.2"]) || anyName(names, /phau thuat.*(long nguc|phoi|thuc quan|trung that)|(long nguc|phoi|thuc quan|trung that).*phau thuat|cat (thuy |phan )?phoi|rua phoi toan bo|noi soi mang phoi/), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện, đối chiếu VBHN 17/VBHN-BYT Danh mục 2 mục 10 ngày 16/12/2026: ho máu hoặc nghi ngờ ho máu một bên phổi; HOẶC chỉ định phẫu thuật vùng lồng ngực; HOẶC chỉ định rửa phổi toàn bộ, nội soi màng phổi — ba nhánh đều được thanh toán, nhánh phẫu thuật/rửa phổi/nội soi màng phổi nhận diện theo tên dịch vụ cùng ca); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "BURN_BATH_NO_BURN_DX", label: "Tắm điều trị bệnh nhân bỏng khi không có ICD bỏng", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /tam dieu tri.*bong|bong.*tam dieu tri/.test(k), satisfied: ({ codes, line }) => {
      if (!hasIcd(codes, ["T20~T32"])) return false;
      // VBHN 17 Danh mục 2: trẻ em ≥ 10% diện tích cơ thể (≥ 2 vùng chi thể); người lớn ≥ 20% (≥ 3 vùng). T31.0 = < 10%; T31.1 = 10–19%; T31.2+ = ≥ 20%.
      const big = hasIcd(codes, ["T31.2~T31.9"]), mid = hasIcd(codes, ["T31.1"]), small = hasIcd(codes, ["T31.0"]);
      if (big || (!small && !mid)) return true; // đủ diện tích hoặc không có mã diện tích → không đủ dữ liệu để loại (số vùng chi thể không có trong dữ liệu)
      if (mid) { const ag = lineAge(line); return !(ag !== null && ag >= 18); } // 10–19%: chỉ loại khi chắc chắn là người lớn (≥ 18 tuổi)
      return false; // chỉ có T31.0 (< 10%): không đạt cho cả trẻ em và người lớn
    }, basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: tắm điều trị bệnh nhân hồi sức, cấp cứu bỏng — diện tích bỏng, loại bệnh viện cần hồ sơ); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "BOTULINUM_BLADDER_NO_DX", label: "Tiêm Botulinum vào cơ thành bàng quang khi không có ICD bàng quang tăng hoạt/tổn thương thần kinh", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /botulinum.*bang quang|bang quang.*botulinum/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["N32.8", "N31", "G95", "G04", "G12.2", "D33", "S14", "S24", "S34", "I60~I69", "S06", "G35", "C71", "Q05", "Q06"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: tiêm botulinum vào cơ thành bàng quang — bàng quang tăng hoạt nguyên phát hoặc do tổn thương tủy/não, nứt đốt sống); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "HYPERBARIC_OXYGEN_NO_WOUND", label: "Oxy cao áp khi không có ICD vết thương/loét mạn tính", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /oxy cao ap/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["L97", "L98.4", "L89", "E10.5", "E11.5", "E12.5", "E13.5", "E14.5", "I83.0", "I83.2", "T81.3"]), basis: "VBHN 17/VBHN-BYT Danh mục 2 mục 17 (trang 34): vết thương mạn tính không liền sau 6 tuần đã áp dụng phương pháp khác (thời gian cần hồ sơ). Đã thu hẹp: bỏ E10–E14 (mọi đái tháo đường), chỉ giữ đái tháo đường có biến chứng tuần hoàn ngoại vi (E1x.5) cùng các mã loét/vết thương. Ánh xạ ICD là của QARICA" },
  { id: "SWALLOW_TRAINING_NO_DX", label: "Tập nuốt khi không có ICD phù hợp", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /^tap nuot/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["R13"]), basis: "VBHN 17/VBHN-BYT Danh mục 2 mục 39 (trang 38), văn bản hiện hành: người bệnh có rối loạn nuốt, tối đa 05 lần/lượt KCB. Danh sách bệnh nền cũ (TBMMN, chấn thương sọ não, Parkinson...) đã bỏ khỏi văn bản nên quy tắc chỉ còn xét mã R13 (rối loạn nuốt). Ánh xạ ICD là của QARICA" },
  { id: "VORTEX_BATH_NO_SUDECK", label: "Bồn xoáy/bể sục khi không có ICD hội chứng Sudeck/mỏm cụt đau", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /bon xoay|be suc/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["M89.0", "G90.5", "G56.4", "T87.3", "T87.6"]), basis: "TT 39/2024/TT-BYT (DVKT có điều kiện: điều trị bằng bồn xoáy hoặc bể sục — hội chứng đau loạn dưỡng/Sudeck hoặc mỏm cụt đau, tối đa 5 lần/đợt); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bản, cần xác nhận (chưa DATA_VERIFIED)" },
  { id: "EGD_WITH_HEART_FAILURE", label: "Nội soi thực quản-dạ dày-tá tràng ở người bệnh suy tim", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /noi soi (thuc quan|da day|ta trang)/.test(k), satisfied: ({ codes }) => !hasIcd(codes, ["I50"]) || hasIcd(codes, ["K92"]), basis: "QĐ 3805/QĐ-BYT (quy trình 14, 15, 63, 64): chống chỉ định NS thực quản-dạ dày-tá tràng với suy tim, trừ phát hiện suy tim sau chỉ định hoặc cấp cứu xuất huyết tiêu hóa có hội chẩn; ICD I50 chỉ là chỉ báo — cần hồ sơ (thời điểm phát hiện, hội chẩn); ánh xạ ICD do QARICA suy, chưa DATA_VERIFIED" },
  { id: "RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX", label: "Vận động trị liệu hô hấp khi không có ICD bệnh phổi mạn tính", todo: "Điều kiện thanh toán theo văn bản là bệnh/chỉ định cụ thể; ICD của ca chưa thấy nhóm bệnh phù hợp. Đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /van dong tri lieu ho hap/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["J40~J47", "J60~J70", "J84", "J96.1", "E84", "J98"]), basis: "QĐ 1981/QĐ-BYT (Hô hấp): chỉ định ở bệnh phổi tắc nghẽn mạn tính, bệnh phổi mạn khác giai đoạn ổn định; giai đoạn ổn định cần hồ sơ; ánh xạ ICD do QARICA suy, chưa DATA_VERIFIED" },
  { id: "TROPONIN_NO_CARDIAC", label: "Troponin khi không có bệnh tim thiếu máu/cơ tim", todo: "Giảm trừ nếu người bệnh không có nhồi máu cơ tim, viêm cơ tim, hội chứng vành cấp hoặc bệnh lý phù hợp.", risk: "LOW",
    test: (k) => /troponin/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I20~I25", "I26", "I30~I43", "I46", "I47", "I48", "I49", "I50", "R07", "N17~N19", "R57", "J81"]), basis: "Chuyên đề xét nghiệm: troponin không phù hợp ở người bệnh không có các bệnh lý tim mạch" },
  { id: "PRO_GRP_NO_SCLC", label: "Pro-GRP khi không có ung thư phổi", todo: "Giảm trừ nếu người bệnh không có chẩn đoán ung thư biểu mô phổi tế bào nhỏ.", risk: "MEDIUM",
    test: (k) => /pro ?grp/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["C34", "D38.1", "D02.2"]), basis: "Chuyên đề xét nghiệm: Pro-GRP chỉ thực hiện cho người bệnh ung thư biểu mô phổi tế bào nhỏ" },
  { id: "ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE", label: "Alpha chymotrypsin khi không có chấn thương, phẫu thuật, bỏng", todo: "Giảm trừ nếu người bệnh không có phẫu thuật, chấn thương hoặc bỏng.", risk: "MEDIUM",
    test: (k) => /chymotrypsin|chymotripsin|alpha ?choay|katrypsin|alphachymotrypsin/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["S00~S99", "T00~T35", "T79"]) || anyName(names, /^phau thuat|^cat |^mo |^khau /), basis: "TT 20/2022/TT-BYT: alpha chymotrypsin thanh toán cho phù nề do chấn thương, phẫu thuật, bỏng" },
  { tt24: true, id: "SUBGLOTTIC_ETT_NO_VENTILATION", label: "Ống nội khí quản có cửa hút trên bóng chèn khi ca không có dịch vụ thở máy", todo: "TT 24/2025/TT-BYT Điều 1 khoản 6b (bổ sung STT 88a, mã N04.01.031): chỉ thanh toán khi người bệnh TIÊN LƯỢNG thở máy trên 48 giờ. Tiên lượng là nhận định lâm sàng, dữ liệu nhập không có; quy tắc chỉ báo khi ca không có dịch vụ thở máy/thông khí nhân tạo nào — đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /noi khi quan.*(cua hut tren bong chen|hi.?low|evac)|(hi.?low|evac).*noi khi quan|cua hut tren bong chen/.test(k), satisfied: ({ names }) => anyName(names, /tho may|thong khi nhan tao/), basis: "TT 24/2025/TT-BYT Điều 1 khoản 6 điểm b (STT 88a, cột 5: thanh toán trong trường hợp người bệnh tiên lượng thở máy trên 48 giờ) — đã đọc bản gốc PDF cổng Chính phủ" },
  { tt24: true, id: "CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY", label: "Bộ dẫn lưu kín khi ca không có phẫu thuật sọ não", todo: "TT 24/2025/TT-BYT Điều 1 khoản 6b (bổ sung STT 97a, mã N04.02.041): bộ dẫn lưu kín chỉ thanh toán trong trường hợp phẫu thuật sọ não. Dữ liệu nhập chỉ có tên dịch vụ nên không phân biệt được các loại bộ dẫn lưu khác (nếu bệnh viện dùng mã VTYT riêng cho loại khác thì quy tắc này có thể báo thừa) — đối chiếu mã VTYT với Phụ lục 01.", risk: "LOW",
    test: (k) => /\bbo dan luu kin\b/.test(k), satisfied: ({ names }) => anyName(names, /phau thuat.*(so nao|nao that|hop so|noi so)|\b(mo|khoan|cat bo) (xuong )?so\b|(mo|khoan|ha ap luc|dan luu).*(so nao|nao that)|(so nao|noi so).*phau thuat/), basis: "TT 24/2025/TT-BYT Điều 1 khoản 6 điểm b (STT 97a, cột 5: thanh toán trong trường hợp phẫu thuật sọ não) — đã đọc bản gốc" },
  { tt24: true, id: "DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE", label: "Hệ thống điện cực kích thích não sâu khi ca không có phẫu thuật đặt điện cực sâu điều trị Parkinson", todo: "TT 24/2025/TT-BYT Điều 1 khoản 6b (bổ sung STT 174a, mã N06.06.090): chỉ thanh toán khi thực hiện DVKT 'Phẫu thuật đặt điện cực sâu điều trị bệnh Parkinson' theo quy định của Bộ Y tế; mức thanh toán 240.000.000 đồng. Quy tắc xét theo DVKT đi kèm trong dữ liệu; chưa tính tiền vì cần giá mua vào/đối chiếu hồ sơ.", risk: "MEDIUM",
    test: (k) => /kich thich nao sau/.test(k) && /(dien cuc|he thong|may)/.test(k) && !/phau thuat|dat dien cuc/.test(k), satisfied: ({ names }) => anyName(names, /(dat|cay) dien cuc sau|phau thuat.*dien cuc sau|dien cuc sau.*parkinson/), basis: "TT 24/2025/TT-BYT Điều 1 khoản 6 điểm b (STT 174a: thanh toán khi thực hiện DVKT phẫu thuật đặt điện cực sâu điều trị Parkinson; mức 240.000.000 đ) — đã đọc bản gốc" },
  { id: "HLA_TYPING_NO_TRANSPLANT", label: "Định type HLA khi ca không có chỉ định/dịch vụ ghép tế bào gốc hoặc ghép tạng", todo: "VBHN 17/VBHN-BYT Danh mục 2 (TT 39/2024) — Định type HLA: thanh toán khi người bệnh có chỉ định ghép tế bào gốc tạo máu đồng loài hoặc ghép tạng, hoặc xét nghiệm cho đơn vị tế bào gốc/tạng ghép cho người bệnh. Chỉ định ghép nằm trong hồ sơ, không có trong dòng chi phí; quy tắc chỉ báo khi ca không có dịch vụ/ICD liên quan đến ghép — đối chiếu bệnh án (kể cả xét nghiệm cho người hiến).", risk: "LOW",
    test: (k) => /(dinh type hla|type hla)/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["Z94", "Z52", "T86"]) || anyName(names, /ghep (te bao goc|tuy|tang|than|gan|tim|phoi)|thu thap.*te bao goc|nguoi hien/), basis: "VBHN 17/VBHN-BYT Danh mục 2, STT 172–173 (TT 39/2024) — đã đọc văn bản gốc (OCR) và đối chiếu điều kiện thực thi" },
  { id: "CD25_NO_HLH_OR_TRANSPLANT", label: "Định lượng CD25 (IL-2R) hòa tan khi không có hội chứng thực bào/tăng hoạt tính lympho T/sau ghép tế bào gốc", todo: "VBHN 17 Danh mục 2 — CD25 hòa tan (ELISA): chẩn đoán và đánh giá điều trị hội chứng thực bào tế bào máu; tăng hoạt tính lympho T; sau ghép tế bào gốc tạo máu. ICD D76.1–D76.3 (thực bào máu) và Z94 là ánh xạ của QARICA từ tên bệnh, cần xác nhận; 'tăng hoạt tính lympho T' không có ICD riêng nên cần đối chiếu bệnh án.", risk: "LOW",
    test: (k) => /(cd25|il ?2 ?r\b|il-?2r)/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["D76.1~D76.3", "Z94"]) || anyName(names, /ghep te bao goc/), basis: "VBHN 17/VBHN-BYT Danh mục 2 (CD25) — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy từ tên bệnh" },
  { id: "C_DIFFICILE_NO_DIARRHEA", label: "Clostridium (difficile) khi ca không có ICD tiêu chảy", todo: "VBHN 17 Danh mục 2 — Clostridium nuôi cấy/C. difficile miễn dịch: người bị tiêu chảy nghi nhiễm C. difficile sau điều trị kháng sinh. Chỉ xét sự có mặt của ICD tiêu chảy/nhiễm Clostridium; không kiểm được 'sau điều trị kháng sinh' từ dữ liệu nhập (kháng sinh có thể ở đợt trước).", risk: "LOW",
    test: (k) => /(clostridium|c\.? ?difficile)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["A04", "A09", "K52", "K59.1", "R19.7"]), basis: "VBHN 17/VBHN-BYT Danh mục 2 (Clostridium) — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy từ tên bệnh" },
  { id: "COLONY_CULTURE_NO_DX", label: "Nuôi cấy cụm tế bào gốc khi ca không có ghép tự thân/suy tủy/bạch cầu mạn dòng tủy", todo: "VBHN 17 Danh mục 2 — nuôi cấy cụm tế bào gốc (colony forming culture): ghép tế bào gốc tự thân; hoặc đánh giá khả năng sinh máu của tế bào gốc tủy xương trong suy tủy xương, bệnh bạch cầu mạn dòng tủy. ICD D61, C92.1 là ánh xạ của QARICA, cần xác nhận.", risk: "LOW",
    test: (k) => /(cum te bao goc|colony forming)/.test(k), satisfied: ({ codes, names }) => hasIcd(codes, ["D61", "C92.1", "Z94"]) || anyName(names, /ghep te bao goc/), basis: "VBHN 17/VBHN-BYT Danh mục 2 (colony forming culture) — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy từ tên bệnh" },
  { id: "AORTIC_ROOT_VALVE_NO_ROOT_DX", label: "Ống van động mạch chủ khi ca không có ICD hẹp/hở van ĐMC kèm phồng, lóc hoặc nhiễm trùng gốc ĐMC", todo: "VBHN 14/VBHN-BYT Phụ lục 01, STT 141 (N06.01.060): thanh toán trong phẫu thuật hở/hẹp van động mạch chủ có kèm phồng gốc, lóc gốc hoặc nhiễm trùng gốc động mạch chủ. ICD ánh xạ (I71, I35, I33, I38, I39) do QARICA suy từ tên bệnh; 'gốc ĐMC' thường không có mã riêng nên cần đối chiếu bệnh án/biên bản mổ.", risk: "LOW",
    test: (k) => /ong van dong mach chu/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I71", "I35", "I33", "I38", "I39"]), basis: "VBHN 14/VBHN-BYT Phụ lục 01 STT 141 — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy ra" },
  { id: "PULMONARY_VALVE_CONDUIT_NO_DX", label: "Ống van động mạch phổi sinh học khi ca không có ICD bệnh van/thân ĐM phổi hoặc tim bẩm sinh liên quan", todo: "VBHN 14/VBHN-BYT Phụ lục 01, STT 142 (N06.01.070): thanh toán trong phẫu thuật thay van/thân ĐM phổi do hẹp/hở/teo van ĐM phổi (Fallot), thiểu sản van có liền vách liên thất, viêm nội tâm mạc nhiễm trùng, thất phải hai đường ra, chuyển vị đại động mạch có hẹp van ĐM phổi và bệnh lý khác không tạo hình được. ICD ánh xạ (I37, I33, Q20–Q22, Q25.5) do QARICA suy ra.", risk: "LOW",
    test: (k) => /ong van dong mach phoi/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["I37", "I33", "Q20~Q22", "Q25.5", "Q25.6"]), basis: "VBHN 14/VBHN-BYT Phụ lục 01 STT 142 — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy ra" },
  { tt24: true, id: "Y90_MICROSPHERE_NO_LIVER_CANCER", label: "Hạt vi cầu Y-90 khi ca không có ung thư gan nguyên phát hoặc thứ phát chưa di căn ngoài gan", todo: "TT 24/2025/TT-BYT Điều 1 khoản 6 điểm a, STT 330 (N08.00.460): thanh toán tỷ lệ 40% trong ung thư gan nguyên phát chưa di căn hoặc ung thư gan thứ phát chưa di căn ngoài gan, không thể phẫu thuật. ICD ánh xạ (C22, C78.7) do QARICA suy; 'chưa di căn' và 'không thể phẫu thuật' cần đối chiếu hồ sơ. Tỷ lệ thanh toán 40% kiểm riêng ở quy tắc tỷ lệ.", risk: "LOW",
    test: (k) => /(vi cau.{0,40}(y ?-?90|yttrium)|y ?-?90.{0,40}vi cau|sir-?spheres|therasphere)/.test(k), satisfied: ({ codes }) => hasIcd(codes, ["C22", "C78.7"]), basis: "TT 24/2025/TT-BYT Điều 1 khoản 6, STT 330 — đã đọc văn bản gốc (PDF có lớp chữ); áp dụng theo tt24Applicability" },
  { id: "CATIONIC_EMULSION_NO_OCULAR_SURFACE_PROCEDURE", label: "Dung dịch nhũ tương tích điện dương bảo vệ bề mặt nhãn cầu khi ca không có thủ thuật/phẫu thuật can thiệp bề mặt nhãn cầu", todo: "VBHN 14/VBHN-BYT Phụ lục 01, STT 253 (N07.03.230): thanh toán trong các dịch vụ kỹ thuật là thủ thuật, phẫu thuật có can thiệp bề mặt nhãn cầu. Quy tắc chỉ nhận diện từ tên dịch vụ trong ca (giác mạc, kết mạc, phaco, thể thủy tinh, laser mắt…); danh sách tên chưa đầy đủ nên chỉ cảnh báo đối chiếu, không tính tiền.", risk: "LOW",
    test: (k) => /(nhu tuong.{0,30}tich dien duong|cationorm)/.test(k), satisfied: ({ names }) => anyName(names.filter((n) => !/nhu tuong|cationorm/.test(n)), /(giac mac|ket mac|phaco|thuy tinh the|nhan cau|glocom|bong vong mac|mong mat|laser.*(mat|vong mac|giac mac)|cat bo.*(mong|u ket mac)|chap|leo mat)/), basis: "VBHN 14/VBHN-BYT Phụ lục 01 STT 253 — đã đọc văn bản gốc (OCR, ảnh trang cùng trang 26); danh sách tên thủ thuật nhận diện là của QARICA" },
  { id: "MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI", label: "Chụp cộng hưởng từ gan với chất tương phản đặc hiệu mô khi ca không có chụp CHT gan thường trước đó", todo: "VBHN 17/VBHN-BYT Danh mục 2 (TT 39/2024) — CHT gan với chất tương phản đặc hiệu mô: thanh toán khi đã chụp CHT gan thường nhưng chưa xác định được bản chất khối u. Chỉ kiểm được trong cùng ca: phiếu CHT gan thường có thể nằm ở đợt/cơ sở khác nên chỉ cảnh báo đối chiếu, không tính tiền.", risk: "LOW",
    test: (k) => /cong huong tu.{0,20}gan.{0,60}(dac hieu mo|primovist|eovist|gadoxet)/.test(k), satisfied: ({ names }) => anyName(names.filter((n) => !/dac hieu mo|primovist|eovist|gadoxet/.test(n)), /(cong huong tu|\bcht\b|\bmri\b).{0,25}\bgan\b/), basis: "VBHN 17/VBHN-BYT Danh mục 2 — đã đọc văn bản gốc (OCR, dòng 'bản chất khối u'); điều kiện tiên quyết kiểm trong cùng ca" },
  { id: "ANTIBODY_IDENTIFICATION_NO_SCREENING", label: "Định danh kháng thể bất thường khi ca không có xét nghiệm sàng lọc kháng thể bất thường", todo: "VBHN 17/VBHN-BYT Danh mục 2 (TT 39/2024) — Định danh kháng thể bất thường: thanh toán khi kết quả xét nghiệm sàng lọc kháng thể bất thường dương tính. Kết quả dương tính không có trong dòng chi phí; quy tắc chỉ kiểm có dòng sàng lọc trong cùng ca (sàng lọc có thể ở đợt/cơ sở khác) nên chỉ cảnh báo đối chiếu, không tính tiền.", risk: "LOW",
    test: (k) => /dinh danh khang the/.test(k), satisfied: ({ names }) => anyName(names.filter((n) => !/dinh danh khang the/.test(n)), /(sang loc.{0,30}khang the|khang the bat thuong|coombs|nghiem phap coombs)/), basis: "VBHN 17/VBHN-BYT Danh mục 2 — đã đọc văn bản gốc (OCR, dòng 'kết quả xét nghiệm kháng thể bất thường dương tính'); điều kiện tiên quyết kiểm trong cùng ca" },
];

// ---------- Thuốc: chỉ định/chống chỉ định theo ICD của ca ----------

type DrugRoute = "inj" | "oral";
type DrugIcd = { id: string; /** Thuốc chỉ nêu cho trẻ dưới số tuổi này: người bệnh >= ngưỡng thì cảnh báo (thiếu ngày sinh → không kết luận phần tuổi). */ underAge?: number; label: string; test: RegExp; route?: DrugRoute; /** Điều kiện thanh toán KHÔNG kiểm được bằng ICD — ICD phù hợp chỉ là điều kiện cần, không đủ để kết luận đạt. */ extra?: string; allow?: string[]; deny?: string[]; /** Mã chống chỉ định không còn tính khi ca có mã ngoại lệ (vd blốc nhĩ thất kèm máy tạo nhịp Z95.0). */ denyExceptWith?: Record<string, string[]>; todo: string; basis: string; skipIfSurgery?: boolean; /** Ca có giường hồi sức: điều kiện thanh toán có nhánh dự phòng loét stress hồi sức tích cực (VBHN 15 STT 677, 682–685) → không kết luận. */ skipIfIcu?: boolean; /** Điều kiện thanh toán đã đọc trực tiếp từ ảnh trang VBHN 15: ca có albumin máu ≤ 2,5 g/dl thì không báo (nhánh albumin máu của STT 463). */ skipIfAlbuminLow?: boolean };

// Đường dùng suy từ TÊN dòng thuốc (đã bỏ dấu, viết thường). Hai tập nhận diện KHÔNG chồng lấn: một tên chỉ thuộc một đường hoặc "không xác định".
// Tên có cả dấu hiệu tiêm lẫn uống (mâu thuẫn) hoặc không có dấu hiệu nào → null → không kết luận, đếm vào INSUFFICIENT_DATA (drug_route_unknown).
const INJ_ROUTE = /\b(tiem|inj|injection|tiem truyen|dung dich tiem|bom tiem|ong tiem|ong|lo|vial|ampoule|amp)\b/;
const ORAL_ROUTE = /\b(uong|vien|nen|nang|goi|siro|syrup|cap|tab|tablet|capsule|dung dich uong|hon dich uong)\b/;
export function drugRouteOf(k: string): DrugRoute | null {
  const inj = INJ_ROUTE.test(k), oral = ORAL_ROUTE.test(k);
  if (inj === oral) return null;
  return inj ? "inj" : "oral";
}
const DRUG_ICD: DrugIcd[] = [
  { id: "GINKGO_OUT_OF_SCOPE", label: "Ginkgo biloba ngoài chỉ định thanh toán", test: /ginkgo/, allow: ["I73", "I70.2", "E10.3", "E11.3", "E12.3", "E13.3", "E14.3", "H36.0", "H81", "H90", "H91", "H93.1", "R42"], todo: "Quỹ BHYT thanh toán đau do viêm động mạch (đau cách hồi), bệnh võng mạc đái tháo đường, chóng mặt/ù tai/giảm thính lực, Raynaud (TT 36/2015/TT-BYT); đối chiếu chẩn đoán.", basis: "TT 36/2015/TT-BYT (theo sổ tay chuyên đề thuốc #11)" },
  { id: "GLUTATHIONE_OUT_OF_SCOPE", label: "Glutathion ngoài chỉ định thanh toán", extra: "đường dùng (chỉ truyền tĩnh mạch), phác đồ hóa/xạ trị platinum, xét nghiệm bạch cầu trung tính, hạng bệnh viện", test: /glutathion/, allow: ["C00~C97", "Z51.0", "Z51.1", "K12.3", "D70"], todo: "Chỉ thanh toán đường truyền tĩnh mạch cho giảm bạch cầu/viêm niêm mạc miệng do xạ trị, dự phòng bệnh thần kinh do cisplatin/dẫn xuất platinum (CV 1455/QLD-ĐK); đối chiếu chẩn đoán và phác đồ.", basis: "CV 1455/QLD-ĐK ngày 02/3/2022; TT 30/2018/TT-BYT (theo sổ tay chuyên đề thuốc #3)" },
  { id: "GALANTAMINE_INJ_OUT_OF_SCOPE", label: "Galantamin tiêm ngoài chỉ định thanh toán", extra: "tuổi, mức độ liệt/chức năng, hạng/chuyên khoa bệnh viện, thời gian điều trị", test: /galantamin/, route: "inj", allow: ["G82", "G83", "G95", "I69", "G80", "K56", "R33", "N31", "T44", "G58", "G62", "G63", "G64"], todo: "Quỹ BHYT thanh toán liệt vận động sau bệnh tủy sống, mất vận động sau đột quỵ/liệt não trẻ em, liệt ruột–bàng quang sau mổ, giải độc atropin, bệnh lý thần kinh ngoại vi rối loạn vận động (nội trú); đối chiếu chẩn đoán.", basis: "TT 30/2018/TT-BYT, TT 01/2020/TT-BYT, TT 20/2022/TT-BYT (theo sổ tay chuyên đề thuốc #19)" },
  { id: "GALANTAMINE_ORAL_NOT_ALZHEIMER", label: "Galantamin uống khi không có sa sút trí tuệ Alzheimer", extra: "mức độ sa sút trí tuệ (nhẹ–trung bình), thang điểm MMSE/ADAS-cog, chuyên khoa kê đơn", test: /galantamin/, route: "oral", allow: ["G30", "F00"], todo: "Quỹ BHYT thanh toán sa sút trí tuệ nhẹ đến trung bình trong bệnh Alzheimer; đối chiếu chẩn đoán.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT (theo sổ tay chuyên đề thuốc #20)" },
  { id: "TACROLIMUS_OUT_OF_SCOPE", label: "Tacrolimus ngoài chỉ định", extra: "loại ghép/bệnh cụ thể, tuổi (viêm gan tự miễn, lupus trẻ em), phác đồ, nồng độ thuốc, hạng bệnh viện", test: /tacrolimus(?!.*(dung ngoai|boi|mo boi|thuoc mo|ointment|topical))/, allow: ["Z94", "T86", "K75.4", "M32", "N04", "N08.5"], todo: "VBHN 15 STT 423 (ảnh trang gốc): thanh toán theo chỉ định tờ HDSD kèm hồ sơ đăng ký, hướng dẫn chẩn đoán điều trị huyết học/ghép tạng của Bộ Y tế, hoặc ghép tim/phổi/tụy/chi thể/ruột, viêm thận lupus, hội chứng thận hư không đáp ứng/kháng/không dung nạp corticoid; đối chiếu chẩn đoán.", basis: "HDSD thuốc; QĐ 3312/QĐ-BYT ngày 07/8/2015 (theo sổ tay chuyên đề thuốc #40)" },
  { id: "RITUXIMAB_NOT_NHL", label: "Rituximab khi không có u lympho không Hodgkin", extra: "tế bào B CD20 dương tính (hóa mô miễn dịch), phác đồ/số chu kỳ, hạng bệnh viện", test: /rituximab/, allow: ["C82", "C83", "C85"], todo: "TT 20/2022 chỉ thanh toán u lympho không Hodgkin tế bào B có CD20 dương tính; đối chiếu chẩn đoán và kết quả hóa mô miễn dịch.", basis: "TT 20/2022/TT-BYT (theo sổ tay chuyên đề thuốc #68)" },
  { id: "ZOLEDRONIC_OUT_OF_SCOPE", label: "Acid zoledronic ngoài chỉ định", extra: "hạng bệnh viện/khoa chuyên khoa theo chỉ định, chẩn đoán xác nhận (di căn xương, loãng xương T-score), liều và đường dùng", test: /zoledron/, allow: ["C79.5", "M80", "M81"], todo: "TT 20/2022: ung thư di căn xương (hạng ĐB/I/II), loãng xương (BV Lão khoa TW, khoa cơ xương khớp hạng ĐB/I); Văn bản không nêu tăng calci máu ác tính hay đa u tủy nên đã bỏ E83.5, C90. v2.1: hạng bệnh viện theo chỉ định cũng xét ở quy tắc này.", basis: "VBHN 15/VBHN-BYT Phụ lục I STT 93 (hợp nhất TT 20/2022, sửa đổi TT 37/2024)" },
  { id: "IMMUNE_GLOBULIN_OUT_OF_SCOPE", label: "Immune globulin ngoài chỉ định thanh toán", extra: "đường dùng, tuổi, kháng thể IgG, đáp ứng corticoid (ITP), phác đồ, hạng bệnh viện", test: /(immune globulin|immunoglobulin|globulin mien dich)/, allow: ["D69.3", "G61.0", "M30.3", "D80", "D81", "D83", "D84", "B05", "B08.4", "A40", "A41", "M35.8", "U10", "U12", "T88.1"], todo: "Quỹ BHYT thanh toán ITP không đáp ứng corticoid, Guillain-Barré, Kawasaki, nhiễm trùng nặng giảm IgG, thiếu hụt IgG, tay-chân-miệng, sởi (TT 01/2020/TT-BYT); đối chiếu chẩn đoán/xét nghiệm IgG.", basis: "TT 01/2020/TT-BYT (theo sổ tay chuyên đề thuốc #36)" },
  { id: "AMOXICILLIN_SULBACTAM_INJ", label: "Amoxicilin + sulbactam ngoài chỉ định BHYT", test: /amoxicillin.*sulbactam|amoxicilin.*sulbactam/, route: "inj", allow: ["H65", "H66", "J12~J18"], todo: "Quỹ BHYT chỉ thanh toán trong viêm tai giữa và viêm phổi cộng đồng; đối chiếu chẩn đoán.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT" },
  { id: "COMPOUND_NUTRITION_RENAL_ORAL", label: "Đạm thận dạng uống ngoài chỉ định", test: /ketosteril|nephgold|a ?xit amin.*(than|thiet yeu)|keto ?analog/, allow: ["N17~N19", "R39.2", "E87.5"], todo: "Quỹ BHYT chỉ thanh toán điều trị suy thận mạn, tăng ure máu; đối chiếu chẩn đoán.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT" },
  { id: "GLUCOSAMINE_NOT_KNEE_OA", label: "Glucosamin khi không thoái hóa khớp gối", test: /glucosamin/, allow: ["M17"], todo: "Quỹ BHYT chỉ thanh toán thoái hóa khớp gối nhẹ và trung bình.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT" },
  { id: "DIACEREIN_OUT_OF_SCOPE", label: "Diacerein khi không thoái hóa khớp háng/gối hoặc có bệnh gan", test: /diacerein/, allow: ["M16", "M17"], deny: ["K70~K77"], todo: "Không dùng khi có bệnh gan, không có thoái hóa khớp háng/gối (tuổi ≥ 65 cần đối chiếu riêng).", basis: "CV 5543/QLD-ĐK" },
  { id: "NIMODIPINE_NOT_SAH", label: "Nimodipin khi không xuất huyết dưới nhện/màng não", test: /nimodipin/, allow: ["I60", "S06.6"], todo: "Quỹ BHYT thanh toán điều trị xuất huyết màng não do phình mạch não hoặc chấn thương.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT" },
  { id: "PIRACETAM_INJ_NOT_MYOCLONUS", label: "Piracetam tiêm khi không giật rung cơ vỏ não", test: /piracetam/, route: "inj", allow: ["G25.3"], todo: "Quỹ BHYT thanh toán dạng tiêm trong giật rung cơ có nguồn gốc vỏ não.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT" },
  { id: "VINPOCETINE_NOT_VASCULAR_DEMENTIA", label: "Vinpocetin tiêm khi không sa sút trí tuệ do mạch", test: /vinpocetin/, route: "inj", allow: ["F01"], todo: "Đối chiếu dạng tiêm và triệu chứng thần kinh của sa sút trí tuệ nguyên nhân mạch; ICD I67/I69 không tự chứng minh sa sút trí tuệ. Không xác định tiền.", basis: "TT 20/2022/TT-BYT, TT 30/2018/TT-BYT, 5195/BYT-BH" },
  { id: "THIOCTIC_NOT_DIABETIC_NEUROPATHY", label: "Acid thioctic khi không viêm đa dây thần kinh đái tháo đường", test: /thioctic|thioctat/, allow: ["E10.4", "E11.4", "E12.4", "E13.4", "E14.4", "G63.2"], todo: "Quỹ BHYT thanh toán rối loạn cảm giác do viêm đa dây thần kinh đái tháo đường.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT" },
  { id: "ALBUMIN_NOT_SHOCK_ARDS", skipIfAlbuminLow: true, label: "Albumin truyền khi không có sốc/hội chứng suy hô hấp tiến triển", test: /(human albumin|albutein|plasbumin|alburaas|albumin \d+ ?%)/, allow: ["R57", "J80"], extra: "hoặc albumin máu ≤ 2,5 g/dl (cần kết quả xét nghiệm — không có trong dòng chi phí)", todo: "Albumin chỉ thanh toán khi albumin máu ≤ 2,5 g/dl, sốc hoặc hội chứng suy hô hấp tiến triển (thanh toán 70%). Ánh xạ ICD (R57 sốc; J80 hội chứng suy hô hấp tiến triển) là của QARICA; đã bỏ J96 (suy hô hấp nói chung, rộng hơn văn bản). Thiếu ICD thì chỉ đối chiếu.", basis: "VBHN 15/VBHN-BYT Phụ lục I STT 463" },
  { id: "GALANMER_NOT_B12_ANEMIA", label: "Galanmer (mecobalamin) khi không có thiếu máu hồng cầu to/bệnh thần kinh ngoại biên do thiếu B12", test: /galanmer/, allow: ["D51", "D52", "D53.1", "E53.8", "G63.4"], todo: "Chỉ định thiếu máu hồng cầu khổng lồ, bệnh lý thần kinh ngoại biên do thiếu vitamin B12.", basis: "Thông báo sau kỳ giám định (BHXH tỉnh, thuốc thường bị xuất toán: Galanmer); TT 30/2018, TT 20/2022 — ánh xạ ICD do QARICA suy, cần khoa Dược xác nhận" },
  { id: "OBIKITON_NOT_MALNUTRITION", label: "Obikiton khi không có suy dinh dưỡng hoặc người bệnh từ 6 tuổi trở lên", underAge: 6, test: /obikiton/, allow: ["E40~E46", "R63.6"], todo: "Chỉ định trẻ em dưới 6 tuổi suy dinh dưỡng (điều kiện tuổi <6 chưa kiểm — cần ngày sinh).", basis: "Thông báo sau kỳ giám định (Obikiton); TT 30/2018, TT 20/2022 — ánh xạ ICD do QARICA suy, cần khoa Dược xác nhận" },
  { id: "CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX", label: "Thuốc chứa calci khi không có chẩn đoán thiếu calci/loãng xương", test: /(a[. ]?t calcium|calcichew|caldihasan|pharmasmooth|bonevit)/, allow: ["E58", "E83.5", "E55", "M80~M83", "N25.0", "E20", "E21", "E89.2"], todo: "Thuốc chứa calci cần chẩn đoán phù hợp (thiếu calci, loãng xương) theo QĐ 3879/QĐ-BYT; bằng chứng xét nghiệm calci/loãng xương cần hồ sơ.", basis: "Thông báo sau kỳ giám định (A.T Calcium, Calcichew, Caldihasan, Pharmasmooth, Bonevit); QĐ 3879/QĐ-BYT — ánh xạ ICD do QARICA suy, cần xác nhận" },
  { id: "ALFUZOSIN_NOT_BPH", label: "Alfuzosin khi không có u phì đại tiền liệt tuyến", test: /alfuzosin/, allow: ["N40", "N41", "N13.8"], todo: "Chỉ định điều trị triệu chứng bướu lành tiền liệt tuyến.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY", label: "L-Ornithin-L-Aspartat khi không bệnh não gan", test: /ornithin/, allow: ["K72", "K76.7", "K70.4", "K71.1"], todo: "Quỹ BHYT thanh toán dạng tiêm cho bệnh não do gan từ giai đoạn 2 trở lên (West Haven). Đã bỏ K74 (xơ gan nói chung, rộng hơn văn bản).", basis: "VBHN 15/VBHN-BYT Phụ lục I STT 736" },
  { id: "AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", label: "Aminoleban ngoài chỉ định bệnh não gan", test: /aminoleban/, allow: ["K72", "K76.7", "K70.4", "K74"], todo: "Chỉ định điều trị bệnh lý não do gan ở bệnh nhân suy gan mạn.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "SILYMARIN_NOT_LIVER", label: "Silymarin khi không có bệnh gan/nhiễm độc gan", test: /silymarin|silygamma|carsil|fynkhepar/, allow: ["K70~K77", "T51", "T62", "T61", "B15~B19"], todo: "Chỉ định hỗ trợ điều trị viêm gan, xơ gan, gan nhiễm mỡ, nhiễm độc gan.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "MECLOFENOXATE_OUT_OF_SCOPE", label: "Meclofenoxat ngoài chỉ định", test: /meclofenoxat/, allow: ["R54", "F01", "F03", "S06", "I60~I64", "I69", "G31"], todo: "Chỉ định lão hóa não, chấn thương sọ não, đột quỵ não.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "PEPTIDE_NEURO_OUT_OF_SCOPE", label: "Citicolin/Cerebrolysin/Cholin alfoscerat tiêm ngoài chỉ định đột quỵ, chấn thương sọ não", test: /(citicolin|cerebrolysin|cholin alfoscerat|choline alfoscerat|panax notoginseng).*(tiem|inj|ong|lo)|(citicolin|cerebrolysin|cholin alfoscerat|choline alfoscerat).*\d+ ?m(g|l)/, allow: ["I60~I69", "S06", "G93.1", "G93.5", "G46"], todo: "Chỉ định đột quỵ cấp, sau chấn thương và phẫu thuật chấn thương sọ não, sau phẫu thuật thần kinh sọ.", basis: "TT 30/2018/TT-BYT, TT 20/2022/TT-BYT", skipIfSurgery: true },
  { id: "ACID_SUPPRESSION_NO_GI_DX", label: "Thuốc ức chế tiết acid khi không có chẩn đoán dạ dày–thực quản", test: /pantoprazol|esomeprazol|omeprazol|rabeprazol|lansoprazol|dexlansoprazol/, skipIfIcu: true, allow: ["K20~K31", "K92", "E16.4", "B98.0", "J95.4", "K44", "K57", "R10.1", "R12", "R13", "T39", "Z76", "K86.0"], todo: "VBHN 15 STT 677, 682–685 (ảnh trang gốc): thanh toán theo chỉ định trong tờ HDSD kèm hồ sơ đăng ký thuốc, hoặc hướng dẫn chẩn đoán điều trị của Bộ Y tế, hoặc dự phòng loét dạ dày tá tràng/xuất huyết tiêu hóa do stress ở người bệnh hồi sức tích cực. Famotidin (STT 675) KHÔNG có điều kiện thanh toán nên không thuộc quy tắc này. ICD chỉ là chỉ báo thô; ca có giường hồi sức không kết luận.", basis: "VBHN 15/VBHN-BYT STT 677, 682–685 (đã đối chiếu ảnh trang gốc; ICD do QARICA suy, ánh xạ chỉ là chỉ báo)" },
  { id: "CORYOL_CONTRAINDICATED", label: "Coryol (carvedilol) ở người bệnh suy gan/hen/sốc tim/blốc nhĩ thất độ II–III/suy nút xoang", test: /coryol|carvedilol/, deny: ["K72", "J45", "J46", "R57.0", "I44.1", "I44.2", "I49.5"], denyExceptWith: { "I44.1": ["Z95.0"], "I44.2": ["Z95.0"], "I49.5": ["Z95.0"] }, todo: "Dược thư quốc gia Việt Nam 2022 (QĐ 3445/QĐ-BYT, trang 374–377) chống chỉ định carvedilol khi suy tim không ổn định/mất bù, hen phế quản hoặc co thắt phế quản, sốc do tim, suy nút xoang, nhịp chậm dưới 50 nhịp/phút, blốc nhĩ thất độ II–III (trừ khi đặt máy tạo nhịp vĩnh viễn), huyết áp tâm thu dưới 85 mmHg, suy gan có triệu chứng. Suy tim mạn ổn định là CHỈ ĐỊNH của carvedilol (Dược thư; QĐ 1857/QĐ-BYT năm 2022), nên mã suy tim (I50) không còn bị cảnh báo; suy tim mất bù, nhịp chậm, huyết áp thấp không nhận được từ ICD, cần đối chiếu hồ sơ. Ca có mã máy tạo nhịp (Z95.0) thì blốc nhĩ thất, suy nút xoang không bị cảnh báo.", basis: "Dược thư quốc gia Việt Nam 2022 (QĐ 3445/QĐ-BYT) trang 374–377" },
  { id: "VITAMIN_3B_IN_MALIGNANCY", label: "Vitamin 3B ở người bệnh u ác tính", test: /vitamin 3b|3b ?neuro/, deny: ["C00~C97"], todo: "Chống chỉ định cho người bệnh u ác tính.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "URSODEOXYCHOLIC_CONTRAINDICATED", label: "Ursodeoxycholic acid ở người bệnh có chống chỉ định", test: /ursodeoxycholic|ursodiol|ursobil|ursolic/, deny: ["K81.0", "K83.0", "K83.1", "K73", "K50", "K25", "K26", "K27"], todo: "Chống chỉ định viêm cấp túi mật/đường mật, tắc mật, viêm gan mạn, Crohn, loét dạ dày–tá tràng.", basis: "TT 20/2022/TT-BYT, TT 30/2018/TT-BYT" },
  { id: "GABAPENTIN_PREGABALIN_OUT_OF_SCOPE", label: "Gabapentin/Pregabalin ngoài chỉ định động kinh cục bộ, đau thần kinh", extra: "loại động kinh, đau thần kinh sau zona/đái tháo đường, xơ cơ (Pregabalin), phác đồ", test: /gabapentin|pregabalin/, allow: ["G40", "G41", "G50~G64", "B02.2", "E10.4", "E11.4", "E12.4", "E13.4", "E14.4", "M79.2", "M79.7", "G89"], todo: "Hướng dẫn sử dụng/Dược thư: hỗ trợ điều trị động kinh cục bộ, đau do viêm dây thần kinh ngoại biên; Pregabalin thêm đau cơ xơ hóa (chuyên đề TH_TP8, TH_TP27).", basis: "Hướng dẫn sử dụng thuốc, Dược thư QG (chuyên đề thuốc, chưa đối chiếu văn bản gốc)" },
  { id: "ITOPRIDE_NOT_GASTRITIS", label: "Itoprid khi không có chẩn đoán viêm dạ dày mạn/rối loạn tiêu hóa chức năng", extra: "triệu chứng, thời gian viêm dạ dày mạn", test: /itoprid/, allow: ["K29", "K30", "K31"], todo: "Hướng dẫn sử dụng: triệu chứng dạ dày–ruột do viêm dạ dày mạn (chuyên đề TH_TP10).", basis: "Hướng dẫn sử dụng thuốc (chuyên đề thuốc)" },
  { id: "OSELTAMIVIR_NOT_INFLUENZA", label: "Oseltamivir khi không có chẩn đoán cúm", extra: "xét nghiệm cúm, thời gian khởi phát, đối tượng nguy cơ", test: /oseltamivir|tamiflu/, allow: ["J09", "J10", "J11"], todo: "TT 20/2022: quỹ BHYT thanh toán điều trị nhiễm virus cúm (chuyên đề TH_TP17).", basis: "TT 20/2022/TT-BYT (chuyên đề thuốc; chưa đối chiếu cột điều kiện trên bản gốc)" },
  { id: "PROSTATE_HERBAL_NOT_BPH", label: "Permixon/Tadimax khi không có u lành tuyến tiền liệt (hoặc u xơ tử cung với Tadimax)", extra: "mức độ triệu chứng, hạng bệnh viện, danh mục trúng thầu", test: /permixon|tadimax/, allow: ["N40", "D25"], todo: "Hướng dẫn sử dụng: u lành tuyến tiền liệt; Tadimax thêm u xơ tử cung (chuyên đề TH_TP18, TH_TP21).", basis: "Hướng dẫn sử dụng thuốc (chuyên đề thuốc)" },
  { id: "SGLT2_NOT_DM_CKD_HF", label: "Dapagliflozin/Empagliflozin khi không có đái tháo đường típ 2, suy thận mạn hoặc suy tim", extra: "HDSD của sản phẩm, mức lọc cầu thận, phân suất tống máu nếu phù hợp; tỷ lệ thanh toán 70% theo PL I STT 778–779 TT20 cần đối chiếu hiệu lực", test: /dapagliflozin|empagliflozin|forxiga|jardiance/, allow: ["E11", "N18", "I50"], todo: "Chỉ sàng lọc chỉ định theo HDSD sản phẩm; PL I STT 778–779 TT20 ghi tỷ lệ 70%, không quy định danh sách ICD đóng. Không xác định tiền.", basis: "Hướng dẫn sử dụng thuốc (chuyên đề thuốc)" },
  { id: "FLUNARIZINE_NOT_MIGRAINE", label: "Flunarizin khi không có đau nửa đầu", extra: "đã thất bại/không dung nạp biện pháp điều trị khác", test: /flunarizin/, allow: ["G43"], todo: "TT 20/2022 cột 8: dự phòng cơn đau nửa đầu khi biện pháp khác không hiệu quả hoặc kém dung nạp (chuyên đề TH_TP7).", basis: "TT 20/2022/TT-BYT (chuyên đề thuốc; chưa đối chiếu bản gốc)" },
  { id: "ETORICOXIB_CONTRAINDICATED", label: "Etoricoxib ở người bệnh thiếu máu cục bộ tim/não", test: /etoricoxib|etorix|arcoxia/, deny: ["I20~I25", "I63~I66", "G45"], todo: "Hướng dẫn sử dụng/Dược thư: chống chỉ định bệnh thiếu máu cục bộ tim, đột quỵ (chuyên đề TH_TP6).", basis: "Hướng dẫn sử dụng thuốc, Dược thư QG" },
  { id: "FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", label: "Levofloxacin/Ofloxacin ở người bệnh động kinh", test: /levofloxacin|ofloxacin/, deny: ["G40", "G41"], todo: "Hướng dẫn sử dụng/Dược thư: thận trọng–chống chỉ định ở người bệnh động kinh (chuyên đề TH_TP12, TH_TP16).", basis: "Hướng dẫn sử dụng thuốc, Dược thư QG" },
  { id: "CODEINE_ASTHMA_CONTRAINDICATED", label: "Thuốc chứa codein ở người bệnh hen", test: /codein/, deny: ["J45", "J46"], todo: "Hướng dẫn sử dụng/Dược thư: chống chỉ định ở người bệnh hen (chuyên đề TH_TP4).", basis: "Hướng dẫn sử dụng thuốc, Dược thư QG" },
  { id: "MELANOV_RENAL_CONTRAINDICATED", label: "Melanov-M (glibenclamid + metformin) ở người bệnh suy thận", test: /melanov/, deny: ["N17~N19"], todo: "Hướng dẫn sử dụng: chống chỉ định suy thận (chuyên đề TH_TP13).", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "METFORMIN_CONTRAINDICATED", label: "Metformin ở người bệnh có chống chỉ định", test: /metformin/, deny: ["E87.2", "E10.1", "E11.1", "E12.1", "E13.1", "E14.1", "N17", "N18.5", "N19", "R57", "A41"], todo: "Chống chỉ định nhiễm toan chuyển hóa, tiền hôn mê/ nhiễm toan ceton, suy thận, nhiễm trùng nặng, sốc.", basis: "TT 20/2022/TT-BYT, TT 30/2018/TT-BYT" },
  { id: "TOLPERISONE_NOT_POST_STROKE_SPASTICITY", label: "Tolperison (Mydocalm) khi không có chẩn đoán đột quỵ/co cứng cơ", test: /tolperison|mydocalm/, allow: ["I60~I69", "R29.1"], extra: "co cứng cơ SAU ĐỘT QUỴ (mức độ, thời điểm — không kiểm được bằng ICD); R29.1 chép theo bảng nguồn, ICD này vốn là hội chứng màng não nên cần khoa Dược xác nhận", todo: "Quỹ BHYT thanh toán điều trị co cứng cơ sau đột quỵ. Đối chiếu chẩn đoán đột quỵ/di chứng và mô tả co cứng trong bệnh án.", basis: "TT 20/2022/TT-BYT; bảng 'CĐ thuốc' trong tài liệu T10.2024 (nguồn nội bộ, chưa đối chiếu bản ký gốc). I60–I69 do QARICA suy từ điều kiện 'sau đột quỵ'" },
  { id: "ERLOTINIB_NOT_NSCLC", label: "Erlotinib khi không có chẩn đoán ung thư phổi", test: /erlotinib|tarceva/, allow: ["C34"], extra: "ung thư phổi KHÔNG phải tế bào nhỏ có EGFR dương tính (mô bệnh học, xét nghiệm EGFR — không kiểm được bằng ICD)", todo: "Quỹ BHYT thanh toán điều trị ung thư phổi không tế bào nhỏ có EGFR dương tính. Đối chiếu mô bệnh học và kết quả EGFR.", basis: "TT 20/2022/TT-BYT; bảng 'CĐ thuốc' T10.2024 (nguồn nội bộ). C34 do QARICA suy từ vị trí ung thư" },
  { id: "TRASTUZUMAB_NOT_HER2_CANCER", label: "Trastuzumab khi không có chẩn đoán ung thư vú/dạ dày", test: /trastuzumab|herceptin/, allow: ["C50", "C16"], extra: "HER2 dương tính; tỷ lệ thanh toán 60% (vú) hoặc 50% (dạ dày tiến triển/di căn) — không kiểm được bằng ICD", todo: "Quỹ BHYT thanh toán 60% ung thư vú HER2+, 50% ung thư dạ dày tiến triển/di căn HER2+. Đối chiếu HER2 và tỷ lệ thanh toán.", basis: "TT 20/2022/TT-BYT; bảng 'CĐ thuốc' T10.2024 (nguồn nội bộ). C50/C16 do QARICA suy từ vị trí ung thư" },
  { id: "SORAFENIB_NOT_HCC_THYROID", label: "Sorafenib khi không có chẩn đoán ung thư gan/tuyến giáp", test: /sorafenib|nexavar/, allow: ["C22", "C73", "C64"], extra: "tỷ lệ thanh toán 50% (gan, tuyến giáp) hoặc 30% (thận); ung thư tuyến giáp biệt hóa tiến triển đã thất bại điều trị iod phóng xạ — không kiểm được bằng ICD", todo: "Quỹ BHYT thanh toán 50% ung thư biểu mô tế bào gan, ung thư tuyến giáp biệt hóa tiến triển; 30% ung thư tế bào biểu mô thận tiến triển (VBHN 15 STT 401, đã đối chiếu ảnh trang gốc). Đối chiếu điều kiện và tỷ lệ thanh toán.", basis: "VBHN 15/VBHN-BYT STT 401 (ảnh trang gốc); TT 20/2022/TT-BYT. C22/C73/C64 do QARICA suy từ vị trí ung thư" },
  { id: "TRIMETAZIDINE_CONTRAINDICATED", label: "Trimetazidin (Vastarel) ở người bệnh có chống chỉ định", test: /trimetazidin|vastarel/, deny: ["G20", "N18.4"], todo: "Đối chiếu chống chỉ định: bệnh Parkinson, suy thận nặng (nguồn: danh mục thuốc giám định của khoa Dược, cột chống chỉ định).", basis: "Danh mục thuốc giám định 2024 của khoa Dược (nguồn nội bộ, chưa đối chiếu bản ký gốc)" },
  { id: "TRIMETAZIDINE_NOT_ANGINA", label: "Trimetazidin (Vastarel) khi không có chẩn đoán đau thắt ngực/bệnh tim thiếu máu cục bộ", test: /trimetazidin|vastarel/, allow: ["I20", "I25"], extra: "đau thắt ngực ổn định chưa kiểm soát đầy đủ hoặc không dung nạp liệu pháp khác (không kiểm được bằng ICD); mã I20.0 (không ổn định) chỉ là điều kiện cần", todo: "Quỹ BHYT thanh toán điều trị triệu chứng đau thắt ngực ổn định không kiểm soát đầy đủ/không dung nạp liệu pháp khác. Đối chiếu chẩn đoán và hồ sơ.", basis: "Danh mục thuốc giám định 2024 của khoa Dược (cột Mã ICD chẩn đoán: I25; I20) + bảng thanh toán STT 492 trong nguồn P0 (I20.1/I20.8/I20.9)" },
  { id: "IVABRADINE_CONTRAINDICATED", label: "Ivabradin ở người bệnh có chống chỉ định", test: /ivabradin/, deny: ["R57.0", "I21", "I22", "I20.0"], todo: "Chống chỉ định sốc tim, nhồi máu cơ tim cấp, đau thắt ngực không ổn định.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "GLICLAZIDE_METFORMIN_CONTRAINDICATED", label: "Gliclazid + metformin ở người bệnh có chống chỉ định", test: /gliclazid.*metformin|metformin.*gliclazid/, deny: ["E10", "K72", "N17~N19", "J44", "I50"], todo: "Chống chỉ định đái tháo đường phụ thuộc insulin, suy gan, suy thận, bệnh phổi tắc nghẽn mạn, suy tim.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "DICLOFENAC_CONTRAINDICATED", label: "Diclofenac ở người bệnh có chống chỉ định", test: /diclofenac|diclophenac/, deny: ["I50", "I20~I25", "I63~I66", "I73.9", "K25~K27"], todo: "Chống chỉ định suy tim, bệnh tim thiếu máu cục bộ, bệnh mạch não/ngoại biên, loét dạ dày–tá tràng.", basis: "CV 5749/QLD-ĐK ngày 27/4/2017" },
  { id: "FENTANYL_PATCH_NOT_CANCER", label: "Fentanyl dán ngoài da khi không có ung thư", extra: "điều kiện bổ sung của PL I (hạng bệnh viện, tỷ lệ thanh toán, phác đồ) không kiểm được bằng ICD", test: /fentanyl.*(\bdan\b|patch|mieng dan)|duragesic/, allow: ["C00~C97"], todo: "Quỹ BHYT thanh toán: Giảm đau do ung thư. Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 40/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "OXYCODONE_NOT_CANCER", label: "Oxycodon uống khi không có ung thư", extra: "điều kiện bổ sung của PL I (hạng bệnh viện, tỷ lệ thanh toán, phác đồ) không kiểm được bằng ICD", test: /oxycodon/, route: "oral", allow: ["C00~C97"], todo: "Quỹ BHYT thanh toán: Giảm đau do ung thư (thanh toán 50%). Quy tắc chỉ áp cho dạng uống (theo tên mục PL I); dạng tiêm hoặc không xác định được đường dùng từ tên thuốc thì không kết luận. Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 55/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "ALENDRONATE_NOT_OSTEOPOROSIS", label: "Alendronat khi không có loãng xương", extra: "điều kiện bổ sung của PL I (hạng bệnh viện, tỷ lệ thanh toán, phác đồ) không kiểm được bằng ICD", test: /alendronat/, allow: ["M80", "M81"], todo: "Quỹ BHYT thanh toán: Loãng xương, chỉ tại BV Lão khoa TW và khoa cơ xương khớp BV hạng ĐB/I. Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 82/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "PEGINTERFERON_NOT_HCV", label: "Peginterferon khi không có viêm gan C", extra: "điều kiện bổ sung của PL I (hạng bệnh viện, tỷ lệ thanh toán, phác đồ) không kiểm được bằng ICD", test: /peginterferon|pegylated interferon|pegasys|pegintron/, allow: ["B17.1", "B18.2"], todo: "Quỹ BHYT thanh toán: Viêm gan C khi không dùng được DAA (thanh toán 30%). Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 279/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "PEMETREXED_NOT_NSCLC_MESOTHELIOMA", label: "Pemetrexed khi không có ung thư phổi/trung biểu mô màng phổi", extra: "mô bệnh học không phải tế bào nhỏ (ung thư phổi không tế bào nhỏ), tỷ lệ thanh toán 50%, phác đồ — ICD C34 gồm cả ung thư phổi tế bào nhỏ nên chỉ là điều kiện cần", test: /pemetrexed/, allow: ["C34", "C45.0"], todo: "Quỹ BHYT thanh toán: Ung thư phổi không tế bào nhỏ, trung biểu mô màng phổi ác tính (thanh toán 50%). Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 382/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "ABIRATERONE_NOT_PROSTATE_CA", label: "Abirateron khi không có ung thư tiền liệt tuyến", extra: "điều kiện bổ sung của PL I (hạng bệnh viện, tỷ lệ thanh toán, phác đồ) không kiểm được bằng ICD", test: /abirateron/, allow: ["C61"], todo: "Quỹ BHYT thanh toán: Ung thư tiền liệt tuyến sau thất bại nội tiết/hóa trị (thanh toán 30%). Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 403/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "LEVONORGESTREL_IUS_NOT_MENORRHAGIA", label: "Levonorgestrel đặt tử cung khi không có rong kinh vô căn", extra: "điều kiện bổ sung của PL I (hạng bệnh viện, tỷ lệ thanh toán, phác đồ) không kiểm được bằng ICD", test: /levonorgestrel.*(tu cung|iud|ius)|mirena/, allow: ["N92.0", "N92.1"], todo: "Quỹ BHYT thanh toán: Rong kinh vô căn. Đối chiếu chẩn đoán.", basis: "TT 20/2022 PL I STT 887/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10)" },
  { id: "CALCIUM_VITAMIN_D_CONTRAINDICATED", label: "Calci + vitamin D3 ở người bệnh có chống chỉ định", test: /calci.*vitamin d3|calcium.*vitamin d3|briozcal|ideos|savprocal|totcal/, deny: ["E83.5", "N20", "D86", "E20"], todo: "Chống chỉ định tăng calci máu/niệu, sỏi thận, sarcoidosis, suy cận giáp.", basis: "Hướng dẫn sử dụng thuốc" },
  { id: "AMPICILLIN_SULBACTAM_NO_INFECTION", label: "Ampicilin + sulbactam khi ca không có chẩn đoán nhiễm khuẩn", extra: "phác đồ dự phòng quanh phẫu thuật (quy tắc nguồn: ngừng sau 24h trừ khi có chỉ định điều trị), số lọ/ngày dùng sau mổ, ngày phẫu thuật", test: /ampicilin.*sulbactam|ampicillin.*sulbactam|sulbactam.*ampicil/, allow: ["A00~A99", "B00~B99", "J00~J22", "J32", "J36", "J85", "J86", "H60~H66", "N10~N12", "N30", "N34", "N39.0", "K35", "K65", "K81", "K83.0", "N70~N73", "N76", "O85", "O86", "G00~G05", "L00~L08", "M00", "M86", "T81.4", "I30", "I33", "A40", "A41"], skipIfSurgery: true, todo: "Chuyên đề PL7 #9: giảm trừ tiêm dự phòng sau phẫu thuật quá 24h ở người bệnh không có chỉ định điều trị bằng ampicilin+sulbactam. QARICA chỉ kiểm được ICD nhiễm khuẩn của ca; ca có phẫu thuật/thủ thuật cùng đợt bị bỏ qua (chưa tính mốc 24h sau mổ). Khác hoạt chất với amoxicilin+sulbactam (căn cứ pháp lý khác).", basis: "Hướng dẫn sử dụng thuốc (chuyên đề PL7 #9; không phải điều kiện thanh toán trong TT 20/2022)" },
  { id: "CEFOTAXIME_GOLDCEFO_NO_INFECTION", label: "Cefotaxim (Goldcefo) khi ca không có chẩn đoán nhiễm khuẩn", extra: "ca có phẫu thuật (dự phòng: chỉ giảm trừ từ lọ thứ 4), số lọ, đơn giá giảm trừ", test: /goldcefo|cefotaxim/, allow: ["A00~A99", "B00~B99", "J00~J22", "J32", "J36", "J85", "J86", "H60~H66", "N10~N12", "N30", "N34", "N39.0", "K35", "K65", "K81", "K83.0", "N70~N73", "N76", "O85", "O86", "G00~G05", "L00~L08", "M00", "M86", "T81.4", "I30", "I33", "A40", "A41"], skipIfSurgery: true, todo: "Chuyên đề PL7 #2: không nhiễm khuẩn và không phẫu thuật → trừ toàn bộ; có phẫu thuật → trừ từ lọ thứ 4. QARICA mới cảnh báo ca không phẫu thuật; ca có phẫu thuật chưa đếm lọ nên bỏ qua.", basis: "Hướng dẫn sử dụng thuốc (chuyên đề PL7 #2)" },
  { id: "PHALINTOP_DIABETES_CONTRAINDICATED", label: "Phalintop ở người bệnh đái tháo đường", test: /phalintop/, deny: ["E10~E14"], todo: "Hướng dẫn sử dụng: chống chỉ định bệnh nhân đái tháo đường (chuyên đề PL7 #56).", basis: "Hướng dẫn sử dụng thuốc (chuyên đề PL7 #56)" },
  { id: "TIOGA_CONTRAINDICATED", label: "Tioga ở người bệnh đái tháo đường hoặc viêm/tắc mật", test: /\btioga\b/, deny: ["E10~E14", "K81.0", "K83.0", "K83.1"], todo: "Hướng dẫn sử dụng: chống chỉ định đái tháo đường, viêm tắc mật (chuyên đề PL7 #59).", basis: "Hướng dẫn sử dụng thuốc (chuyên đề PL7 #59)" },
  { id: "GELACTIVE_FORT_CONTRAINDICATED", label: "Gelactive Fort ở người bệnh có chống chỉ định", extra: "suy thận nặng/thẩm tách máu (không phân biệt được mức độ qua ICD), tuổi dưới 6", test: /gelactive/, deny: ["E80.2", "O14", "K51", "K35", "K56", "K31.1"], todo: "Hướng dẫn sử dụng: chống chỉ định porphyria, tiền sản giật, viêm loét đại tràng, viêm ruột thừa, tắc ruột, hẹp môn vị; suy thận nặng/thẩm tách và trẻ dưới 6 tuổi cần dữ liệu khác (chuyên đề PL7 #52).", basis: "Hướng dẫn sử dụng thuốc (chuyên đề PL7 #52)" },
  { id: "GEFITINIB_NOT_NSCLC", label: "Gefitinib khi không có chẩn đoán ung thư phổi", test: /gefitinib|iressa/, allow: ["C34"], extra: "ung thư phổi KHÔNG phải tế bào nhỏ có EGFR dương tính (mô bệnh học, xét nghiệm EGFR — không kiểm được bằng ICD); tỷ lệ 50%", todo: "Quỹ BHYT thanh toán 50% điều trị ung thư phổi không phải tế bào nhỏ có EGFR dương tính (STT 395).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 395. C34 do QARICA suy từ vị trí ung thư" },
  { id: "IMATINIB_NOT_CML_GIST", label: "Imatinib khi không có bạch cầu tủy mạn hoặc u mô đệm dạ dày ruột", test: /imatinib|glivec/, allow: ["C92.1", "C15~C26", "C48", "C49"], extra: "xác nhận CML/GIST (mô bệnh học, BCR-ABL, CD117); tỷ lệ 80%. ICD của GIST thường mã theo vị trí (C15–C26, C48, C49) nên chỉ là chỉ báo thô", todo: "Quỹ BHYT thanh toán 80% điều trị bệnh bạch cầu tủy mạn (CML) và u mô đệm dạ dày ruột (GIST) (STT 396).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 396. ICD của GIST do QARICA suy từ vị trí" },
  { id: "NILOTINIB_NOT_CML", label: "Nilotinib khi không có bạch cầu tủy mạn", test: /nilotinib|tasigna/, allow: ["C92.1"], extra: "CML không dung nạp hoặc kháng imatinib (tiền sử điều trị không có trong file); tỷ lệ 80%", todo: "Quỹ BHYT thanh toán 80% điều trị CML không dung nạp hoặc kháng với Imatinib (STT 397).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 397. C92.1 do QARICA suy" },
  { id: "BENDAMUSTINE_OUT_OF_SCOPE", label: "Bendamustin khi không có bạch cầu lympho mạn/u lympho không Hodgkin", test: /bendamustin/, allow: ["C91.1", "C82~C85"], extra: "CLL Binet B/C không phù hợp hóa trị với Fludarabin; NHL diễn tiến chậm tiến triển sau Rituximab (tiền sử điều trị không có trong file); tỷ lệ 50%", todo: "Quỹ BHYT thanh toán 50% bệnh bạch cầu lympho mạn Binet B/C không phù hợp Fludarabin; u lympho không Hodgkin diễn tiến chậm tiến triển sau Rituximab (STT 347).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 347. ICD do QARICA suy" },
  { id: "CETUXIMAB_OUT_OF_SCOPE", label: "Cetuximab khi không có ung thư đại trực tràng hoặc ung thư tế bào vảy vùng đầu cổ", test: /cetuximab|erbitux/, allow: ["C18~C21", "C00~C14", "C30~C32", "C76.0"], extra: "ung thư đại trực tràng di căn RAS tự nhiên; ung thư tế bào vảy vùng đầu cổ; chỉ dùng tại BV hạng ĐB/I và BV chuyên khoa ung bướu hạng II; tỷ lệ 50%", todo: "Quỹ BHYT thanh toán 50% ung thư đại trực tràng di căn RAS tự nhiên; ung thư tế bào vảy vùng đầu cổ (STT 393).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 393. ICD do QARICA suy" },
  { id: "VALGANCICLOVIR_NOT_CMV_TRANSPLANT", label: "Valganciclovir khi không có CMV hoặc ghép tạng/tế bào gốc", test: /valganciclovir/, allow: ["B25", "Z94", "T86"], extra: "CMV tái hoạt động trên người ghép tạng hoặc ghép tế bào gốc; tỷ lệ 50%", todo: "Quỹ BHYT thanh toán 50% bệnh do CMV tái hoạt động trên người bệnh ghép tạng hoặc ghép tế bào gốc (STT 285).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 285. ICD do QARICA suy" },
  { id: "APIXABAN_NOT_COVID", label: "Apixaban khi không có COVID-19", test: /apixaban|eliquis/, allow: ["U07", "B34.2"], extra: "điều trị COVID-19 theo hướng dẫn chẩn đoán điều trị của Bộ Y tế (VBHN 15 chỉ nêu chỉ định này; thay đổi sau tháng 12/2024 chưa đối chiếu)", todo: "Theo VBHN 15 STT 562, Quỹ BHYT chỉ thanh toán apixaban trong điều trị COVID-19 theo hướng dẫn của Bộ Y tế.", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 562. U07/B34.2 do QARICA suy" },
  { id: "MOLNUPIRAVIR_NOT_COVID", label: "Molnupiravir khi không có COVID-19", test: /molnupiravir/, allow: ["U07", "B34.2"], extra: "điều trị COVID-19 theo hướng dẫn chẩn đoán điều trị của Bộ Y tế", todo: "Quỹ BHYT thanh toán trong điều trị COVID-19 theo hướng dẫn của Bộ Y tế (STT 287).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 287. U07/B34.2 do QARICA suy" },
  { id: "ELTROMBOPAG_NOT_ITP", label: "Eltrombopag khi không có xuất huyết giảm tiểu cầu miễn dịch mạn", test: /eltrombopag|revolade/, allow: ["D69.3"], extra: "người lớn kháng trị với cắt lách (tiền sử điều trị không có trong file)", todo: "Quỹ BHYT thanh toán khi điều trị xuất huyết giảm tiểu cầu miễn dịch mạn tính ở người lớn kháng trị với cắt lách (STT 483).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 483. D69.3 do QARICA suy" },
  { id: "SILIBININ_NOT_MUSHROOM_POISONING", label: "Silibinin tiêm khi không có ngộ độc nấm", test: /silibinin/, allow: ["T62.0", "T62"], extra: "ngộ độc nấm độc", todo: "Quỹ BHYT thanh toán điều trị ngộ độc nấm (STT 142).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 142. T62 do QARICA suy" },
  { id: "SUCCIMER_NOT_LEAD_POISONING", label: "Succimer khi không có ngộ độc chì", test: /succimer/, allow: ["T56.0"], extra: "ngộ độc chì", todo: "Quỹ BHYT thanh toán điều trị ngộ độc chì (STT 143).", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 143. T56.0 do QARICA suy" },
  { id: "SUGAMMADEX_NO_QUALIFYING_DX", label: "Sugammadex khi ca không có bệnh thuộc nhóm được thanh toán", test: /sugammadex|bridion/, allow: ["J44", "J45", "J46", "I50", "I47", "I48", "I49", "I34~I39", "I20~I25", "E66", "G70", "G71", "G72"], extra: "nhóm thanh toán gồm: đã tiêm giãn cơ mà không đặt được ống NKQ; COPD, hen; suy tim, loạn nhịp, bệnh van tim, mạch vành; béo phì BMI >30; bệnh thần kinh–cơ; chống chỉ định neostigmin/atropin — một số nhóm không có mã ICD nên ICD chỉ là chỉ báo thô, cần đối chiếu hồ sơ gây mê", todo: "Quỹ BHYT thanh toán sugammadex trong 6 trường hợp (STT 144): không đặt được NKQ sau giãn cơ; COPD/hen; suy tim, loạn nhịp, bệnh van tim, mạch vành; béo phì BMI >30; bệnh thần kinh–cơ; chống chỉ định neostigmin và atropin; tại BV hạng đặc biệt, hạng I.", basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 144. ICD do QARICA suy; chỉ báo thô" },
];


// ---------- An toàn thuốc theo dữ liệu tham chiếu (PL2/PL3/danh mục tương tác thuốc–bệnh) ----------
const PAY_RATIO_CAPS: { name: string; re: RegExp; cap: number; basis: string; /** Nhóm dòng áp dụng (mặc định thuốc). */ kind?: "SUPPLY"; /** Chỉ áp theo phiên bản TT 24/2025 (tt24Applicability). */ tt24?: boolean; /** Mức theo ICD của ca (trả null = không áp dụng giới hạn). */ capFor?: (codes: string[]) => number | null }[] = [
  { name: "Albumin", re: /(human albumin|albutein|plasbumin|alburaas|albumin \d+ ?%)/, cap: 70, basis: "TT 20/2022/TT-BYT — albumin" },
  { name: "Acid amin + glucose + lipid (đạm 3 ngăn)", re: /(kabiven|smofkabiven|oliclinomel|nutriflex lipid|acid amin.{0,20}glucose.{0,20}lipid|dam 3 ngan|\b3 ngan\b)/, cap: 50, basis: "TT 20/2022/TT-BYT — acid amin + glucose + lipid" },
  { name: "Glutathion", re: /glutathion/, cap: 50, basis: "TT 20/2022/TT-BYT — glutathion" },
  { name: "Gefitinib", re: /gefitinib|iressa/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 395" },
  { name: "Erlotinib", re: /erlotinib|tarceva/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 394" },
  { name: "Afatinib", re: /afatinib|giotrif/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 391" },
  { name: "Imatinib", re: /imatinib|glivec/, cap: 80, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 396" },
  { name: "Nilotinib", re: /nilotinib|tasigna/, cap: 80, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 397" },
  { name: "Nimotuzumab", re: /nimotuzumab/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 398" },
  { name: "Pazopanib", re: /pazopanib|votrient/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 399" },
  { name: "Bevacizumab", re: /bevacizumab|avastin/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 392" },
  { name: "Cetuximab", re: /cetuximab|erbitux/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 393" },
  { name: "Fulvestrant", re: /fulvestrant|faslodex/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 409" },
  { name: "Abirateron", re: /abirateron|zytiga/, cap: 30, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 403" },
  { name: "Carmustin", re: /carmustin/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 353" },
  { name: "Decitabin", re: /decitabin/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 360" },
  { name: "Bendamustin", re: /bendamustin/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 347" },
  { name: "Pemetrexed", re: /pemetrexed|alimta/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 382" },
  { name: "Adalimumab", re: /adalimumab|humira/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 81" },
  { name: "Daclatasvir", re: /daclatasvir/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 275" },
  { name: "Sofosbuvir (đơn chất hoặc phối hợp)", re: /sofosbuvir/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 276–278" },
  { name: "Tegafur + gimeracil + oteracil", re: /tegafur.{0,20}gimeracil|gimeracil/, cap: 70, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 385" },
  { name: "Valganciclovir", re: /valganciclovir/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 285" },
  { name: "Peginterferon alfa (viêm gan C)", re: /peginterferon|pegylated interferon/, cap: 30, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 279 (30% khi không dùng được DAA)" },
  { name: "Paclitaxel dạng liposome/polymeric micelle", re: /paclitaxel.{0,40}(liposom|micelle)/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 381" },
  { name: "Doxorubicin dạng liposome", re: /(doxorubicin|doxorubicine).{0,40}liposom/, cap: 50, basis: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018; ảnh trang gốc đã đối chiếu), STT 362" },
  { name: "Dapagliflozin/Empagliflozin", re: /dapagliflozin|empagliflozin|forxiga|jardiance/, cap: 70, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 778–779: thanh toán 70%" },
  { name: "Cerebrolysin/Citicolin/Cholin alfoscerat/Panax notoginseng", re: /cerebrolysin|citicolin|cholin alfoscerat|choline alfoscerat|panax notoginseng|\bsaponin/, cap: 50, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 940–943: thanh toán 50% trong đột quỵ cấp, sau chấn thương/phẫu thuật chấn thương sọ não, sau phẫu thuật thần kinh sọ não" },
  { name: "Solifenacin", re: /solifenacin|vesicare/, cap: 70, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 432: thanh toán 70%" },
  { name: "Rotigotin", re: /rotigotin|neupro/, cap: 50, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 440: thanh toán 50%" },
  { name: "Hạt vi cầu Y-90", re: /(vi cau.{0,40}(y ?-?90|yttrium)|y ?-?90.{0,40}vi cau|sir-?spheres|therasphere)/, cap: 40, kind: "SUPPLY", tt24: true, basis: "TT 24/2025/TT-BYT Điều 1 khoản 6, STT 330: thanh toán tỷ lệ 40% (ung thư gan không thể phẫu thuật)" },
  { name: "Oxycodon (uống)", re: /oxycodon/, cap: 50, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 55: giảm đau do ung thư; thanh toán 50%" },
  { name: "Sorafenib", re: /sorafenib|nexavar/, cap: 50, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 401: 50% ung thư gan/tuyến giáp; 30% ung thư tế bào biểu mô thận tiến triển", capFor: (codes) => (codes.length && codes.every((c) => /^C64/.test(c)) ? 30 : 50) },
  { name: "Trastuzumab", re: /trastuzumab|herceptin/, cap: 60, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 402: 60% ung thư vú HER2+; 50% ung thư dạ dày tiến xa/di căn HER2+", capFor: (codes) => (codes.length && codes.every((c) => /^C16/.test(c)) ? 50 : 60) },
  { name: "Everolimus", re: /everolimus|afinitor|certican/, cap: 100, basis: "VBHN 15/VBHN-BYT (ảnh trang gốc đã đối chiếu), STT 365: 50% điều trị ung thư; 100% trường hợp khác", capFor: (codes) => (codes.length && codes.every((c) => /^C|^D0/.test(c)) ? 50 : 100) },
];
/** Thuốc thuộc quy định chuyển tiếp Điều 8 khoản 2 TT 20/2022 (VBHN 15): tỷ lệ cũ vẫn áp dụng cho người bệnh đang điều trị trước mốc quy định. */
const PAY_RATIO_TRANSITIONAL = /erlotinib|tarceva|gefitinib|iressa|sorafenib|nexavar|everolimus|afinitor|certican|(doxorubicin|doxorubicine).{0,40}liposom|paclitaxel.{0,40}(liposom|micelle)/;
const NOT_A_DRUG = /^(dinh luong|xet nghiem|chup|sieu am|noi soi|phau thuat|thu thuat|kham|giuong|ghi |do |test |dien |nuoi cay|huyet do|tong phan tich|truyen mau|vat tu|bom tiem|kim )/;
const hasDrug = (k: string, d: DrugName) => d.every((p) => ` ${k} `.includes(` ${p} `));
/** Mã dịch vụ kỹ thuật dạng TT 23 (vd 02.0259.0137): dòng mang mã này là DVKT, không phải thuốc dù tên chứa tên hoạt chất. */
const DVKT_CODE = /^\d{1,2}\.\d{4}(\.|_|$)/;
const isDrugLine = (k: string, l?: ReviewLine) => !NOT_A_DRUG.test(k) && !(l && DVKT_CODE.test((l.item_code ?? "").trim()));
const ageAt = (birth: string | null | undefined, ref: string | null | undefined) => {
  if (!birth || !ref) return null;
  const b = Date.parse(`${birth.slice(0, 10)}T00:00:00Z`); const r = Date.parse(`${ref.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(b) || !Number.isFinite(r) || r < b) return null;
  // Tuổi theo LỊCH: số năm tròn + phần lẻ trong năm hiện tại; đúng sinh nhật thì ra số nguyên (không dùng 365,25 ngày/năm làm lệch biên 18/65 tuổi).
  const bd = new Date(b), rd = new Date(r);
  let years = rd.getUTCFullYear() - bd.getUTCFullYear();
  const anniv = (y: number) => Date.UTC(y, bd.getUTCMonth(), bd.getUTCDate());
  if (r < anniv(rd.getUTCFullYear())) years -= 1;
  const last = anniv(bd.getUTCFullYear() + years), next = anniv(bd.getUTCFullYear() + years + 1);
  return years + (r - last) / Math.max(1, next - last);
};
/** Tuổi tại ngày y lệnh/vào viện: ưu tiên tính từ ngày sinh; không có thì dùng tuổi tính sẵn trong file; không có cả hai thì null (không đánh giá được). */
/** Số THÁNG TUỔI TRÒN theo lịch (ngày sinh → ngày tham chiếu); sinh 10/01 thì đúng 2 tháng tuổi vào 10/03 (không dùng 30,44 ngày/tháng làm lệch biên). */
const ageMonthsAt = (birth: string | null | undefined, ref: string | null | undefined) => {
  if (!birth || !ref) return null;
  const b = new Date(`${birth.slice(0, 10)}T00:00:00Z`), r = new Date(`${ref.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(b.getTime()) || !Number.isFinite(r.getTime()) || r < b) return null;
  return (r.getUTCFullYear() - b.getUTCFullYear()) * 12 + (r.getUTCMonth() - b.getUTCMonth()) - (r.getUTCDate() < b.getUTCDate() ? 1 : 0);
};
export const lineAge = (l: ReviewLine): number | null => ageAt(l.birth_date, l.order_date ?? l.admit_date) ?? (typeof l.age_years === "number" && Number.isFinite(l.age_years) && l.age_years >= 0 && l.age_years <= 130 ? l.age_years : null);
const fmtAge = (a: number) => (a < 2 ? `${Math.floor(a * 12)} tháng` : `${Math.floor(a)} tuổi`);
const MAX_AGE = [
  { id: "DIACEREIN", code: "DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", basis: "CV 5543/QLD-ĐK (thư thông báo của cơ quan quản lý dược, không phải điều kiện thanh toán)", role: "CONTRAINDICATION" as const, test: /diacerein/, maxAge: 65, risk: "HIGH" as const, msg: (a: string) => `Người bệnh ${a}, diacerein không dùng từ 65 tuổi trở lên (bộ v2.1 gộp kiểm tra tuổi vào quy tắc diacerein ngoài chỉ định; chỉ cảnh báo đối chiếu). Cơ sở: CV 5543/QLD-ĐK.` },
  // VBHN 15 STT 933 (đã đối chiếu ảnh trang gốc): Quỹ BHYT thanh toán methylphenidat cho trẻ em dưới 16 tuổi, tại BV hạng đặc biệt, I, II và BV chuyên khoa tâm thần.
  { id: "METHYLPHENIDATE", code: "DRUG_AGE_MAX_METHYLPHENIDATE", basis: "VBHN 15/VBHN-BYT STT 933 (ảnh trang gốc đã đối chiếu): điều kiện thanh toán thuốc", role: "PAYMENT" as const, test: /methylphenidat|ritalin|concerta/, maxAge: 16, risk: "MEDIUM" as const, msg: (a: string) => `Người bệnh ${a}; methylphenidat chỉ được quỹ BHYT thanh toán cho trẻ em dưới 16 tuổi (VBHN 15 STT 933). Cần đối chiếu hồ sơ; chưa xác định tiền.` },
];
/** Tuổi tối thiểu bổ sung từ chuyên đề giám định (Drive "TH CHUYÊN ĐỀ GIÁM ĐỊNH BHYT. 450", PL7 #37): CHỈ là hướng dẫn sử dụng thuốc (HDSD), chưa có căn cứ pháp lý thanh toán → cảnh báo chuyên môn (MEDIUM), không kết luận xuất toán. Nguồn PL2 (sinh tự động) vẫn ở bhyt-drug-safety-data.ts. */
type MinAge = { drugs: string[][]; minAge: number; src: "PL2" | "HDSD" };
const MIN_AGE_ALL: MinAge[] = [...DRUG_MIN_AGE, { drugs: [["moxifloxacin"]], minAge: 18, src: "HDSD" }, { drugs: [["cetirizin"]], minAge: 6, src: "HDSD" }, { drugs: [["loratadin"]], minAge: 2, src: "HDSD" }];

const NEED_DRUG_ICD_SKIP_SURGERY = /^phau thuat|^cat |^mo |^khau /;

// Cặp tương tác chống chỉ định: QĐ 5948/QĐ-BYT (Bảng 3.1, đầy đủ) + các cặp trong sheet khoa Dược chưa có trong QĐ. Tuyệt đối xếp trước, có điều kiện sau, để khi cùng một dòng trùng nhiều cặp thì mức cao được giữ.
type DrugPairRule = { a: DrugName; b: DrugName; stt?: number; cond?: boolean; why?: string };
const pairKey = (a: DrugName, b: DrugName) => [a.join("+"), b.join("+")].sort().join("|");
const QD_PAIR_KEYS = new Set(DRUG_INTERACTIONS_QD5948.map((p) => pairKey(p.a, p.b)));
export const ALL_DRUG_PAIRS: DrugPairRule[] = [
  ...DRUG_INTERACTIONS_QD5948.filter((p) => !p.cond),
  ...DRUG_INTERACTIONS_QD5948.filter((p) => p.cond),
  ...DRUG_CONTRA_PAIRS.filter((p) => !QD_PAIR_KEYS.has(pairKey(p.a, p.b))),
];

export const LAB_DRUG_RULE_CODES: Record<string, string> = {
  ...GUIDELINE_2026_RULE_CODES,
  ...Object.fromEntries(LAB_DRUG_PAIRS.map((r) => [`LAB_PAIR_${r.id}`, r.label])),
  ...Object.fromEntries(INTERVALS.map((i) => [`LAB_INTERVAL_${i.id}`, i.label])),
  ...Object.fromEntries(NEED_RULES.map((r) => [`LAB_NEED_${r.id}`, r.label])),
  ...Object.fromEntries(DRUG_ICD.map((r) => [`DRUG_${r.deny ? "CONTRA" : "INDIC"}_${r.id}`, r.label])),
  DRUG_INDIC_TT20_ICD: "Thuốc có điều kiện thanh toán theo nhóm bệnh (TT 20/2022, thuốc YHCT) kê cho ca có ICD ngoài nhóm được thanh toán",
  DRUG_SAFETY_ICD: "Thuốc có chống chỉ định với bệnh được chẩn đoán (ICD)",
  DRUG_P0_SOURCE_REVIEW: "Thuốc cần đối chiếu điều kiện ICD, tuổi hoặc thanh toán (nguồn nội bộ)",
  DRUG_SAFETY_AGE: "Độ tuổi không phù hợp sử dụng thuốc",
  DRUG_SAFETY_PAIR: "Cặp thuốc tương tác chống chỉ định cùng ngày y lệnh hoặc khoảng ngày kê dùng giao nhau",
  DRUG_AGE_MAX_METHYLPHENIDATE: "Methylphenidat cho người bệnh từ 16 tuổi trở lên",
  DRUG_AGE_COLISTIN_UNDER_2_MONTHS: "Colistin cho trẻ dưới 02 tháng tuổi",
  DRUG_DOSE_OVER_LABEL_MAX: "Liều thuốc vượt liều tối đa theo hướng dẫn sử dụng (Amlodipin, Meloxicam, Saxagliptin theo ngày; Azithromycin theo đợt)",
  DRUG_CLAVULANIC_OVER_200MG: "Amoxicillin + Acid clavulanic: liều một lần quá 200 mg acid clavulanic",
  DRUG_SR_XR_MR_SPLIT_DOSE: "Thuốc giải phóng kéo dài (SR/XR/MR) kê liều lẻ (bẻ viên)",
  LAB_AFB_OVER_2_PER_DAY: "Xét nghiệm AFB quá 2 lần trong ngày y lệnh",
  LAB_CROSSMATCH_OVER_UNITS: "Phản ứng hòa hợp nhiều hơn số túi máu",
  LAB_LDL_WITH_LIPID_PANEL: "LDL tính cùng 3 xét nghiệm mỡ máu còn lại",
  LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN: "Globulin tính cùng protein toàn phần và albumin",
  LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT: "Bilirubin gián tiếp tính cùng bilirubin toàn phần và trực tiếp",
  LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN: "Tỷ lệ A/G tính cùng albumin và globulin/protein toàn phần",
  LAB_CRP_WITH_PROCALCITONIN: "Định lượng CRP/CRPhs chỉ định cùng Procalcitonin",
  DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS: "Meglumin natri succinat (Reamberin) dùng từ ngày thứ 12 trở đi",
  DRUG_PAY_RATIO_OVER_CAP: "Thuốc có tỷ lệ thanh toán quy định (albumin 70%, đạm 3 ngăn 50%, glutathion 50%) nhưng dòng thanh toán cao hơn",
  DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY: "Hút dẫn lưu màng phổi áp lực âm liên tục quá 1 lần trong ngày y lệnh",
  DVKT_CLOSED_SUCTION_OVER_BED_DAYS: "Hút đờm ống thông kín vượt tổng số ngày giường chia 3",
  DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE: "Hút đờm ống thông kín khi ca không có thở máy/đặt nội khí quản/mở khí quản",
  LAB_PROCALCITONIN_OVER_ONCE_PER_DAY: "Procalcitonin thanh toán quá 1 lần trong ngày y lệnh",
  VTYT_IV_CATHETER_OVER_DAYS: "Kim luồn nhiều hơn số ngày dùng thuốc/giường của đợt điều trị",
  VTYT_IOL_OVER_EYES: "Thủy tinh thể nhân tạo nhiều hơn 2 trong một đợt",
  BLOOD_PRICE_OVER_MAX: "Giá máu/chế phẩm máu vượt mức giá tối đa",
  VTYT_PL01_OVER_PAY_CAP: "VTYT có mức thanh toán tối đa tại Phụ lục 01 (stent, khớp nhân tạo, máy tạo nhịp, xi măng, kích thích não sâu): số quỹ thanh toán/đơn giá BHYT vượt mức",
  VTYT_IOL_OVER_PRICE_CAP: "Thủy tinh thể nhân tạo vượt mức thanh toán tối đa",
  VTYT_STENT_MULTI_PAYMENT: "Stent mạch vành phủ thuốc: stent thứ 2 trở đi thanh toán theo tỷ lệ/mức trần",
  VTYT_TOTAL_OVER_45_SALARY: "Sàng lọc tổng chi phí VTYT theo ngày so với trần 45 tháng lương cơ sở/lần DVKT",
};
// Mức thanh toán tối đa VTYT (Phụ lục 01 VBHN 14, TT 24/2025): xem bhyt-vtyt-pay-caps.ts (dùng chung với màn tra cứu).
// TT 15/2023/TT-BYT (hiệu lực 15/9/2023) Điều 3: giá tối đa theo thể tích danh nghĩa (ml) hoặc số đơn vị; chưa gồm vận chuyển, KT bất thường, NAT.
const BLOOD_EFFECTIVE = "2023-09-15";
const BLOOD_EXTRAS_MAX = 17_000 + 17_000 + 210_000;
// QĐ 3833/QĐ-BYT ngày 19/12/2024 thay mức giá tối đa tại Điều 3 TT 15/2023 (bản gốc QĐ 3833 CHƯA đọc được: chưa có bảng giá và ngày hiệu lực) → từ ngày ký trở đi không đối chiếu bảng giá cũ.
const BLOOD_SUPERSEDED_FROM = "2024-12-19";
const BLOOD_MAX: { re: RegExp; by: "ml" | "unit"; max: Record<number, number> }[] = [
  { re: /huyet tuong giau tieu cau/, by: "ml", max: { 100: 219_000, 150: 243_000, 200: 268_000 } },
  { re: /huyet tuong tuoi/, by: "ml", max: { 30: 66_000, 50: 96_000, 100: 163_000, 150: 189_000, 200: 296_000, 250: 363_000 } },
  { re: /huyet tuong dong lanh/, by: "ml", max: { 30: 56_000, 50: 81_000, 100: 128_000, 150: 179_000, 200: 236_000, 250: 283_000 } },
  { re: /khoi hong cau/, by: "ml", max: { 30: 116_000, 50: 166_000, 100: 288_000, 150: 414_000, 200: 536_000, 250: 658_000, 350: 776_000, 450: 874_000 } },
  { re: /mau toan phan/, by: "ml", max: { 30: 111_000, 50: 161_000, 100: 298_000, 150: 429_000, 200: 521_000, 250: 661_000, 350: 786_000, 450: 894_000 } },
  { re: /tua lanh/, by: "ml", max: { 10: 80_000, 50: 369_000, 100: 658_000 } },
  { re: /khoi tieu cau/, by: "unit", max: { 1: 145_000, 2: 301_000, 3: 461_000, 4: 578_000 } },
];
// Stent phủ thuốc thứ 2: 1/2 giá mua, tối đa 18 triệu; thứ 3 và 4: 1/3 giá mua, mỗi stent tối đa 12 triệu; thứ 5 trở đi không thanh toán.
const STENT_NTH: { share: number; cap: number }[] = [{ share: 1 / 2, cap: 18_000_000 }, { share: 1 / 3, cap: 12_000_000 }, { share: 1 / 3, cap: 12_000_000 }];
export const LAB_DRUG_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  ...GUIDELINE_2026_RULE_GUIDE,
  ...Object.fromEntries(LAB_DRUG_PAIRS.map((r) => [`LAB_PAIR_${r.id}`, { title: r.label, todo: `Đối chiếu cùng lần thực hiện, cơ cấu giá và ngoại lệ; không tự tính tiền từ ngày y lệnh. Nội dung chuyên đề cần xác minh: ${r.todo}` }])),
  ...Object.fromEntries(INTERVALS.map((i) => [`LAB_INTERVAL_${i.id}`, { title: i.label, todo: `${i.basis}. Chỉ sàng lọc, cần hồ sơ điều trị, ngày thực hiện, điều kiện thanh toán và ngoại lệ (kể cả bên mắt với ranibizumab); không xác định tiền.` }])),
  ...Object.fromEntries(NEED_RULES.map((r) => [`LAB_NEED_${r.id}`, { title: r.label, todo: `${r.todo} Chỉ cảnh báo đối chiếu; không xác định tiền từ dữ liệu nhập.` }])),
  ...Object.fromEntries(DRUG_ICD.map((r) => [`DRUG_${r.deny ? "CONTRA" : "INDIC"}_${r.id}`, { title: r.label, todo: (r.extra ? `${r.todo} Quy tắc chỉ hỗ trợ đối chiếu theo ICD (ánh xạ của QARICA): ICD thuộc nhóm chỉ định KHÔNG đồng nghĩa đủ điều kiện thanh toán; còn phải đối chiếu ${r.extra}.` : r.todo) + " Cảnh báo chuyên môn; không tự xác định tiền." }])),
  DRUG_P0_SOURCE_REVIEW: { title: LAB_DRUG_RULE_CODES.DRUG_P0_SOURCE_REVIEW, todo: "Nguồn nội bộ chưa xác minh: đối chiếu số đăng ký, tên chế phẩm, tuổi, đường dùng, HDSD và căn cứ thanh toán. Không kết luận vi phạm hay số tiền." },
  DRUG_INDIC_TT20_ICD: { title: LAB_DRUG_RULE_CODES.DRUG_INDIC_TT20_ICD, todo: "Thuốc thuộc Phụ lục I TT 20/2022 hoặc danh mục thuốc YHCT (TT 05/2015 hợp nhất) có ghi chú chỉ thanh toán cho một số bệnh, nhưng ICD của ca không thuộc nhóm đó (nhóm ICD theo bảng \"Thuốc có điều kiện thanh toán\" và \"Thuốc YDCT có ĐK thanh toán\" của phòng). Đối chiếu chẩn đoán trong hồ sơ: bổ sung mã bệnh đúng nếu thiếu, hoặc giải trình. Không áp cho ghi chú chỉ dành cho trạm y tế xã, phòng khám đa khoa, bệnh viện hạng III, IV, ghi chú cho thanh toán theo tờ hướng dẫn sử dụng, và thuốc đã có quy tắc riêng. Cảnh báo; không tự xác định tiền." },
  DRUG_SAFETY_ICD: { title: LAB_DRUG_RULE_CODES.DRUG_SAFETY_ICD, todo: "Thuốc có chống chỉ định với mã bệnh của ca (PL2, danh mục tương tác thuốc–bệnh). Rà lại chẩn đoán và y lệnh; sửa chỉ định hoặc giải trình nếu có lý do đặc biệt." },
  DRUG_SAFETY_AGE: { title: LAB_DRUG_RULE_CODES.DRUG_SAFETY_AGE, todo: "Thuốc không dùng cho trẻ dưới độ tuổi quy định (PL2). Kiểm tra ngày sinh và y lệnh." },
  DRUG_SAFETY_PAIR: { title: LAB_DRUG_RULE_CODES.DRUG_SAFETY_PAIR, todo: "Hai thuốc chống chỉ định phối hợp cùng ngày y lệnh hoặc khoảng ngày kê dùng ngoại trú giao nhau (QĐ 5948/QĐ-BYT Bảng 3.1; một số cặp từ Phụ lục 3 của khoa Dược). Mức CAO: cặp cùng ngày y lệnh chống chỉ định không kèm điều kiện. Mức TRUNG BÌNH: khoảng ngày kê dùng giao nhau chưa xác nhận dùng thực tế, hoặc văn bản chỉ chống chỉ định ở bệnh nhân/chỉ định/đường dùng cụ thể — đọc cột xử trí của STT tương ứng. Rà đơn và điều chỉnh, hoặc giải trình lợi ích/nguy cơ trong hồ sơ." },
  DRUG_DOSE_OVER_LABEL_MAX: { title: LAB_DRUG_RULE_CODES.DRUG_DOSE_OVER_LABEL_MAX, todo: "HDSD/Dược thư: Amlodipin ≤ 10 mg/ngày, Meloxicam ≤ 15 mg/ngày, Saxagliptin ≤ 5 mg/ngày; Azithromycin ≤ 1.500 mg/đợt điều trị (chuyên đề TH_TP1/19/25/3). Chỉ tính khi tên thuốc (hoặc HAM_LUONG nếu tên không ghi) có một hàm lượng mg, có số lượng và số ngày dùng; biệt dược Zaromax, Azicine được nhận là Azithromycin (bộ chuyên đề v4); thuốc phối hợp bị loại. Không quy ra tiền." },
  DRUG_CLAVULANIC_OVER_200MG: { title: LAB_DRUG_RULE_CODES.DRUG_CLAVULANIC_OVER_200MG, todo: "Chuyên đề BHXH TH_TP02 (Curam 1000mg/625mg; bộ chuyên đề v4): liều một lần của Amoxicillin + Acid clavulanic không quá 200 mg acid clavulanic (theo HDSD). Hàm lượng acid clavulanic lấy từ số mg thứ hai của cặp hàm lượng (tên thuốc hoặc HAM_LUONG); số viên/gói mỗi lần đọc từ LIEU_DUNG. Kê lại liều hoặc giải trình theo HDSD. Không quy ra tiền." },
  DRUG_SR_XR_MR_SPLIT_DOSE: { title: LAB_DRUG_RULE_CODES.DRUG_SR_XR_MR_SPLIT_DOSE, todo: "Chuyên đề BHXH TH_TP26 (Dalekine 500, Nifedipin T20 retard; bộ chuyên đề v4): thuốc giải phóng kéo dài/biến đổi không được nhai, bẻ, nghiền. Phát hiện khi LIEU_DUNG ghi liều lẻ (1/2 viên, 0,5 viên) hoặc số lượng có phần lẻ. Trừ viên có vạch chia mà HDSD cho phép bẻ đôi: đối chiếu HDSD trước khi giải trình. Không quy ra tiền." },
  DRUG_AGE_COLISTIN_UNDER_2_MONTHS: { title: LAB_DRUG_RULE_CODES.DRUG_AGE_COLISTIN_UNDER_2_MONTHS, todo: "HDSD: Colistin chống chỉ định cho trẻ < 02 tháng tuổi (chuyên đề tth TH.SC.0048, chưa đủ căn cứ pháp lý). Tuổi tính THEO THÁNG từ ngày sinh và ngày y lệnh; thiếu ngày sinh thì không kết luận." },
  DRUG_AGE_MAX_METHYLPHENIDATE: { title: LAB_DRUG_RULE_CODES.DRUG_AGE_MAX_METHYLPHENIDATE, todo: "VBHN 15 STT 933: quỹ BHYT thanh toán methylphenidat cho trẻ em dưới 16 tuổi, tại bệnh viện hạng đặc biệt, I, II và bệnh viện chuyên khoa tâm thần. Tuổi tính theo ngày sinh/ngày y lệnh; hạng bệnh viện kiểm ở quy tắc thuốc–hạng riêng." },
  DRUG_PAY_RATIO_OVER_CAP: { title: LAB_DRUG_RULE_CODES.DRUG_PAY_RATIO_OVER_CAP, todo: "Tỷ lệ thanh toán tối đa theo danh mục thuốc: albumin 70%, đạm 3 ngăn 50%, glutathion 50% (TT 20/2022); và theo VBHN 15 (đã đối chiếu ảnh trang gốc): gefitinib/erlotinib/afatinib/pazopanib/bevacizumab/cetuximab/pemetrexed/fulvestrant/nimotuzumab 50%, imatinib/nilotinib 80%, abirateron 30%, tegafur+gimeracil+oteracil 70%, dapagliflozin/empagliflozin 70%, sofosbuvir/daclatasvir 50%, sorafenib 50% (30% ung thư thận), trastuzumab 60% (50% dạ dày), everolimus 50% khi điều trị ung thư. Đối chiếu TYLE_TT_DV của dòng thuốc với tỷ lệ quy định; giảm trừ phần vượt. Không tính số tiền (chưa rõ cách XML của đơn vị ghi tỷ lệ trên thành tiền)." },
  DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS: { title: LAB_DRUG_RULE_CODES.DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS, todo: "Hướng dẫn sử dụng: đợt điều trị tối đa 11 ngày (sổ tay chuyên đề thuốc #23). Giảm trừ các ngày dùng từ ngày thứ 12; đối chiếu ngày y lệnh liên tục." },
  DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY: { title: LAB_DRUG_RULE_CODES.DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY, todo: "Dịch vụ hút dẫn lưu khoang màng phổi bằng máy hút áp lực âm liên tục đã tính đủ chi phí 24 giờ (sổ tay chuyên đề DVKT #17); giảm trừ phần vượt 1 lần/ngày y lệnh." },
  DVKT_CLOSED_SUCTION_OVER_BED_DAYS: { title: LAB_DRUG_RULE_CODES.DVKT_CLOSED_SUCTION_OVER_BED_DAYS, todo: "Hút đờm qua ống nội khí quản bằng ống thông kín thanh toán theo số lần thay ống thông (định mức 01 ống/tối thiểu 03 ngày) — sổ tay chuyên đề DVKT #36; số lượng vượt tổng ngày giường/3 cần giải trình." },
  DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE: { title: LAB_DRUG_RULE_CODES.DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE, todo: "Hút đờm ống thông kín chỉ thực hiện ở người bệnh có chỉ định thở máy/đặt nội khí quản/mở khí quản (sổ tay chuyên đề DVKT #35, #59). Ca không có dịch vụ nào trong số đó: đối chiếu hồ sơ, có thể điều chỉnh về giá hút đờm thông thường." },
  LAB_PROCALCITONIN_OVER_ONCE_PER_DAY: { title: LAB_DRUG_RULE_CODES.LAB_PROCALCITONIN_OVER_ONCE_PER_DAY, todo: "VBHN 17 (TT 39/2024) Danh mục 1 mục 12, trang 28: khi theo dõi đáp ứng điều trị, tối đa 01 lần/24 giờ nếu sốc nhiễm trùng hoặc 01 lần/48 giờ nếu nhiễm trùng nặng. Đối chiếu mục đích, thời điểm thực hiện, kết quả, lâm sàng và quy định chuyển tiếp Điều 3; chỉ sàng lọc, không xác định tiền." },
  VTYT_IV_CATHETER_OVER_DAYS: { title: LAB_DRUG_RULE_CODES.VTYT_IV_CATHETER_OVER_DAYS, todo: "Sổ tay chuyên đề giám định: dùng 01 kim luồn/ngày sử dụng thuốc tiêm truyền. Quy tắc chỉ báo khi số kim luồn vượt số ngày có thuốc hoặc ngày giường (cận trên chắc chắn); đối chiếu thay kim theo chỉ định (tắc, viêm tĩnh mạch)." },
  LAB_AFB_OVER_2_PER_DAY: { title: LAB_DRUG_RULE_CODES.LAB_AFB_OVER_2_PER_DAY, todo: "Sàng lọc từ lần thứ 3 trong cùng ngày y lệnh; chưa xác minh căn cứ giới hạn thanh toán 2 lần/ngày. Đối chiếu loại xét nghiệm, mẫu bệnh phẩm và hồ sơ; không xác định tiền." },
  LAB_CROSSMATCH_OVER_UNITS: { title: LAB_DRUG_RULE_CODES.LAB_CROSSMATCH_OVER_UNITS, todo: "TT26/2013/TT-BYT Điều 43 khoản 5: phân biệt chế phẩm máu, phương pháp hòa hợp và xét nghiệm bổ sung. Số lần vượt số túi chỉ là chỉ báo rà soát, không xác định tiền." },
  LAB_LDL_WITH_LIPID_PANEL: { title: LAB_DRUG_RULE_CODES.LAB_LDL_WITH_LIPID_PANEL, todo: "Phân biệt LDL định lượng trực tiếp với LDL tính toán; kiểm tra phương pháp, hóa chất, mã giá và hồ sơ thực tế. Chỉ sàng lọc, chưa xác định tiền." },
  LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN: { title: LAB_DRUG_RULE_CODES.LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN, todo: "Globulin có thể tính từ protein toàn phần và albumin; kiểm tra phương pháp và căn cứ giá áp dụng. Cùng ngày không đủ căn cứ giảm trừ." },
  LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT: { title: LAB_DRUG_RULE_CODES.LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT, todo: "Bilirubin gián tiếp có thể tính từ toàn phần và trực tiếp; đối chiếu ghi chú danh mục giá có hiệu lực áp dụng tại cơ sở và mã thực tế. Chưa xác định tiền." },
  LAB_CRP_WITH_PROCALCITONIN: { title: LAB_DRUG_RULE_CODES.LAB_CRP_WITH_PROCALCITONIN, todo: "VBHN 17 (TT 39/2024) Danh mục 1 mục 11–12, trang 27–28: CRP và Procalcitonin có điều kiện riêng; cùng ngày không tự chứng minh không đủ điều kiện thanh toán. Đối chiếu mục đích, thời điểm, lâm sàng và quy định chuyển tiếp Điều 3; chỉ sàng lọc, không xác định tiền." },
  LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN: { title: LAB_DRUG_RULE_CODES.LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN, todo: "Tỷ lệ A/G có thể tính từ albumin và globulin; đối chiếu ghi chú giá có hiệu lực tại cơ sở, mã và hồ sơ. Chưa xác định tiền." },
  VTYT_IOL_OVER_EYES: { title: LAB_DRUG_RULE_CODES.VTYT_IOL_OVER_EYES, todo: "Mỗi mắt một thủy tinh thể nhân tạo; rà số lượng và định mức. Chỉ cảnh báo, không tính tiền: thể thủy tinh nhân tạo thanh toán theo số lượng thực tế sử dụng, văn bản không ghi giới hạn 2 cái/đợt." },
  BLOOD_PRICE_OVER_MAX: { title: LAB_DRUG_RULE_CODES.BLOOD_PRICE_OVER_MAX, todo: "TT 15/2023/TT-BYT (từ 15/9/2023): giá tối đa theo loại và thể tích máu/chế phẩm máu; được cộng tối đa vận chuyển 17.000đ, kháng thể bất thường 17.000đ, NAT 210.000đ (theo từng loại đơn vị). Đối chiếu đơn giá, thể tích thực và các khoản cộng thêm; phần vượt không được quỹ BHYT thanh toán." },
  VTYT_PL01_OVER_PAY_CAP: { title: LAB_DRUG_RULE_CODES.VTYT_PL01_OVER_PAY_CAP, todo: "VBHN 14/VBHN-BYT (TT 04/2017) Phụ lục 01 cột 5: mức thanh toán tối đa/1 đơn vị — khớp háng toàn phần 45, bán phần 35, khớp gối 45, khớp vai 35; máy tạo nhịp 1 buồng 42, 2 buồng 70, 3 buồng 240, phá rung 260; xi măng 40 (TT 24/2025); điện cực kích thích não sâu 240 (TT 24/2025); stent vành thường 20 triệu; vành phủ thuốc 36 triệu; thận 20; chi 20; cảnh 30; graft ngực 260; graft bụng 280; cover stent 70 (triệu đồng). Phần giá mua vượt mức do người bệnh chi trả, KHÔNG phải sai phạm nếu quỹ chỉ thanh toán trong mức. Chỉ báo khi số quỹ thanh toán (T_BHTT) hoặc đơn giá BHYT (DON_GIA_BH) trên một stent vượt mức; chỉ có giá bệnh viện → không kết luận. Đối chiếu số lượng và từng lần đặt." },
  VTYT_IOL_OVER_PRICE_CAP: { title: LAB_DRUG_RULE_CODES.VTYT_IOL_OVER_PRICE_CAP, todo: "TT 24/2025/TT-BYT (từ 01/9/2025; áp dụng cả đợt điều trị nếu ra viện từ ngày này): quỹ BHYT thanh toán tối đa 3.000.000 đồng/thủy tinh thể nhân tạo. Phần giá vượt do người bệnh chi trả; đối chiếu giá mua vào và phần đã đề nghị thanh toán." },
  VTYT_TOTAL_OVER_45_SALARY: { title: LAB_DRUG_RULE_CODES.VTYT_TOTAL_OVER_45_SALARY, todo: "TT 24/2025/TT-BYT Điều 1 khoản 3a: tổng chi phí thiết bị y tế cho một lần sử dụng dịch vụ kỹ thuật không quá 45 tháng lương cơ sở (tại thời điểm dùng). Thiết bị có tỷ lệ thanh toán riêng ở cột 5 Phụ lục 01 không áp dụng trần này. Hệ thống gộp theo ngày của đợt nên cần tách theo từng dịch vụ kỹ thuật khi đối chiếu hồ sơ." },
  VTYT_STENT_MULTI_PAYMENT: { title: LAB_DRUG_RULE_CODES.VTYT_STENT_MULTI_PAYMENT, todo: "TT 24/2025/TT-BYT Điều 1 khoản 3b (từ 01/9/2025): đặt nhiều stent mạch vành phủ thuốc thì stent thứ 2 thanh toán 1/2 giá mua (tối đa 18 triệu), stent thứ 3 và 4 mỗi stent 1/3 giá mua (tối đa 12 triệu), stent thứ 5 trở đi không thanh toán. Đối chiếu số stent thực đặt, phần đã đề nghị và từng lần thực hiện. Stent thứ nhất cùng thiết bị khác áp trần 45 tháng; stent bổ sung áp cơ chế riêng. Không tự tính giảm trừ từ tổng đợt." },
};

/**
 * Biệt dược trong 27 chuyên đề BHXH đã xuất toán tại bệnh viện (bộ chuyên đề v4, 18/12/2026): nối thêm tên hoạt chất vào khóa tên để các quy tắc
 * so theo hoạt chất (chỉ định, chống chỉ định, liều, tương tác) nhận ra biệt dược. Chỉ thêm, không bỏ chữ nào của tên gốc.
 */
const DRUG_BRAND_ALIASES: readonly (readonly [RegExp, string])[] = [
  [/\bozanier\b/, "levofloxacin"], // TH42
  [/\bvoltaren\b/, "diclofenac"], // TH97
  [/\bneurontin\b/, "gabapentin"], // TH_TP08
  [/\b(?:zaromax|azicine)\b/, "azithromycin"], // TH_TP03
  [/\bcuram\b/, "amoxicillin acid clavulanic"], // TH_TP02
  [/\bforxiga\b/, "dapagliflozin"], // TH_TP05
  [/\bsilygamma\b/, "silymarin"], // TH65, TH_TP20
];
export const withDrugBrandAliases = (k: string): string => {
  const add = DRUG_BRAND_ALIASES.filter(([re, g]) => re.test(k) && !` ${k} `.includes(` ${g} `)).map(([, g]) => g);
  return add.length ? `${k} ${add.join(" ")}` : k;
};
const norm = (l: ReviewLine) => withDrugBrandAliases(normHeader(l.item_name ?? ""));
/** Số đơn vị (viên/gói/ống…) mỗi lần dùng đọc từ LIEU_DUNG, vd "1 viên/lần * 2 lần/ngày", "1/2 viên/lần", "0,5 viên/lần", "nửa viên/lần". null = không đọc được. */
export function unitsPerDose(text: string | null | undefined): number | null {
  const t = (text ?? "").normalize("NFC").toLowerCase().replace(/,/g, ".");
  if (!t.trim()) return null;
  const UNIT = "(?:viên|vien|gói|goi|ống|ong|lọ|lo|túi|tui|chai)";
  const m = t.match(new RegExp(`(\\d+\\s*/\\s*\\d+|\\d+(?:\\.\\d+)?|nửa|nua)\\s*${UNIT}\\s*(?:/|mỗi|moi)\\s*(?:lần|lan)`));
  if (!m) return null;
  const v = m[1].replace(/\s+/g, "");
  if (v === "nửa" || v === "nua") return 0.5;
  if (v.includes("/")) { const [a, b] = v.split("/").map(Number); return b > 0 ? a / b : null; }
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}
/** Hàm lượng acid clavulanic (mg) trên một đơn vị: số mg thứ hai của cặp "875mg + 125mg", "500mg/125mg" trong tên thuốc hoặc HAM_LUONG. null = không tách được (vd chỉ ghi tổng "1000mg", hay dạng mg/ml). */
export function clavulanicMgPerUnit(l: Pick<ReviewLine, "item_name" | "strength">): number | null {
  for (const raw of [l.strength, l.item_name]) {
    const t = (raw ?? "").toLowerCase().replace(/,/g, ".");
    if (/\d\s*ml\b/.test(t)) continue;
    const m = t.match(/(\d+(?:\.\d+)?)\s*(?:mg)?\s*[+/]\s*(\d+(?:\.\d+)?)\s*mg\b/);
    if (m) { const v = Number(m[2]); if (Number.isFinite(v) && v > 0) return v; }
  }
  return null;
}
/** Thuốc dạng giải phóng kéo dài/biến đổi (SR/XR/MR/ER/CR/XL, retard) theo tên hoặc DANG_BAO_CHE; Dalekine theo chuyên đề TH_TP26 (bộ chuyên đề v4). */
const SR_FORM = /\b(?:sr|xr|mr|er|cr|xl|retard)\b|giai phong (?:keo dai|cham|co kiem soat|bien doi|ru)|phong thich (?:keo dai|cham)|tac dung keo dai/;
const SR_BRAND = /\bdalekine\b/;
import { lineAmount as amountOf } from "./bhyt-excess";
const dayNum = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const sameDay = (a: ReviewLine, b: ReviewLine) => !!a.order_date && !!b.order_date && a.order_date.slice(0, 10) === b.order_date.slice(0, 10);
/** Mức lương cơ sở là mức chung toàn quốc theo Nghị định của Chính phủ (không khác theo tỉnh/thành); tra theo ngày sử dụng dịch vụ. 2.340.000: NĐ 73/2024 (từ 01/7/2024); 2.530.000: NĐ 161/2026 (từ 01/7/2026). Khi có nghị định mới chỉ thêm dòng vào bảng. */
export const BASIC_SALARY_BY_DATE: { from: string; amount: number }[] = [
  { from: "2024-07-01", amount: 2_340_000 },
  { from: "2026-07-01", amount: 2_530_000 },
];
export const basicSalaryOn = (day: string): number | null => {
  let cur: number | null = null;
  for (const r of BASIC_SALARY_BY_DATE) if (day >= r.from) cur = r.amount;
  return cur;
};
const VTYT_CAP_MONTHS = 45;

const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null = amountOf(l)): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amount, description,
});

const PANEL_SUBJECT: [string, RegExp][] = [["LAB_LDL_WITH_LIPID_PANEL", /\bldl\b/], ["LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN", /globulin/], ["LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT", /bilirubin gian tiep/], ["LAB_CRP_WITH_PROCALCITONIN", /(\bcrp\b|c reactive)/], ["LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN", /(\bty le a g\b|\ba g\b)/]];

// Only interaction screening uses this enrichment; never replace the original claim name or price.
// A catalogue code can have multiple tender variants. Conflicting ingredient identities are unknown,
// even if one variant is newer: a tender validity date is not a drug identity date.
export type InteractionCatalogItem = { kind: string; code: string | null; attrs: Record<string, unknown> };
export function buildInteractionIngredientIndex(items: readonly InteractionCatalogItem[]): Map<string, string | null> {
  const sets = new Map<string, Set<string>>();
  for (const item of items) {
    if (item.kind !== "DRUG_CATALOG" || !item.code?.trim()) continue;
    const code = item.code.trim().toLowerCase();
    const values = sets.get(code) ?? new Set<string>();
    const variants = Array.isArray(item.attrs?.variants) ? item.attrs.variants : [];
    for (const variant of variants) {
      if (!variant || typeof variant !== "object") continue;
      const active = (variant as Record<string, unknown>).active_ingredient;
      if (typeof active === "string" && normHeader(active)) values.add(normHeader(active));
    }
    sets.set(code, values);
  }
  return new Map([...sets].map(([code, values]) => [code, values.size === 1 ? [...values][0] : null]));
}

/** Danh mục thuốc của cơ sở: mã (mã thuốc, mã HIS, mã BHYT) → hoạt chất và đường dùng. Mã có nhiều hoạt chất khác nhau → null (không suy). */
export type DrugCatalogEntry = { active: string; route: string | null };
export function buildDrugCatalogIndex(items: readonly InteractionCatalogItem[]): Map<string, DrugCatalogEntry | null> {
  const acc = new Map<string, { actives: Set<string>; active: string; routes: Set<string> }>();
  const put = (code: unknown, active: string, route: string) => {
    const k = typeof code === "string" ? code.trim().toLowerCase() : "";
    if (!k) return;
    const e = acc.get(k) ?? { actives: new Set<string>(), active, routes: new Set<string>() };
    e.actives.add(normHeader(active)); if (route) e.routes.add(route); acc.set(k, e);
  };
  for (const item of items) {
    if (item.kind !== "DRUG_CATALOG") continue;
    const variants = Array.isArray(item.attrs?.variants) ? (item.attrs.variants as Record<string, unknown>[]) : [];
    for (const v of variants) {
      if (!v || typeof v !== "object") continue;
      const active = typeof v.active_ingredient === "string" ? v.active_ingredient.trim() : "";
      if (!active) continue;
      const route = typeof v.route === "string" ? v.route.trim() : "";
      put(item.code, active, route); put(v.his_code, active, route); put(v.bhyt_code, active, route);
    }
  }
  return new Map([...acc].map(([k, e]) => [k, e.actives.size === 1 ? { active: e.active, route: e.routes.size === 1 ? [...e.routes][0] : null } : null]));
}
const catalogRoute = (r: string | null | undefined): DrugRoute | null => { const k = normHeader(r ?? ""); if (!k) return null; const inj = /tiem|truyen/.test(k), oral = /uong|ngam/.test(k); return inj === oral ? null : inj ? "inj" : "oral"; };
/** Điều kiện thanh toán theo ICD của các thuốc trong Phụ lục I TT 20/2022 (ngoài các quy tắc thuốc viết riêng ở DRUG_ICD). */
const TT20_ICD = new Map(DRUG_TT20_ICD_INCLUDE.map(([stt, icd, text]) => [stt, { icd: [...icd], text }]));
const YDCT_ICD = new Map(DRUG_YDCT_ICD_INCLUDE.map(([stt, icd, text]) => [stt, { icd: [...icd], text }]));
const PAY_ICD: Record<string, Map<number, { icd: string[]; text: string }>> = { TT20: TT20_ICD, YDCT: YDCT_ICD };
const PAY_LIST_NAME: Record<string, string> = { TT20: "Phụ lục I TT 20/2022", YDCT: "danh mục thuốc YHCT, TT 05/2015 hợp nhất" };
/**
 * Ghi chú thanh toán không nói về bệnh: chỉ áp cho trạm y tế xã/phòng khám đa khoa, chỉ giới hạn hạng bệnh viện,
 * chỉ đổi tỷ lệ thanh toán theo dạng thuốc, chỉ liệt kê tên được thanh toán, hoặc chỉ loại trừ một đường tiêm.
 * Những ghi chú này không đối chiếu được bằng ICD nên không tính là "thuốc chưa có quy tắc ICD".
 */
export function payNoteNotAboutDiagnosis(note: string): boolean {
  const parts = note.replace(/\s+/g, " ").split(/\.\s+(?=[A-ZĐÀ-Ỹ])/).map((x) => x.replace(/^\s*dạng [^:]{1,20}:\s*/i, "").replace(/\.\s*$/, "").trim()).filter(Boolean);
  if (!parts.length) return false;
  return parts.every((x) =>
    /^(đối với\s+)?(các\s+)?(phòng khám|trạm y tế)/i.test(x) ||
    /^thuốc được cấp phát tại trạm y tế/i.test(x) ||
    /^quỹ (bảo hiểm y tế|bhyt)( \(bhyt\))? thanh toán:/i.test(x) ||
    (/thanh toán (trong giới hạn sử dụng )?tại (các )?(bệnh viện|cơ sở)/i.test(x) && !/(điều trị|chỉ định|chẩn đoán)/i.test(x)) ||
    (/thanh toán \d+\s*%/i.test(x) && !/(điều trị|chỉ định|chẩn đoán|người bệnh|bệnh nhân)/i.test(x)) ||
    /không thanh toán trường hợp tiêm/i.test(x));
}
export const DRUG_TT20_ICD_CODE = "DRUG_INDIC_TT20_ICD";
const TT20_NOT_FOR_HOSPITAL = new Set(DRUG_TT20_ICD_EXCLUDE.filter(([, why]) => why.startsWith("Điều kiện chỉ áp cho trạm")).map(([stt]) => stt));
/**
 * Thuốc trong danh mục của cơ sở đã được Rà soát/Kiểm một ca kiểm điều kiện ICD chưa: RULE = có quy tắc (viết riêng hoặc theo ghi chú TT 20);
 * NOT_APPLICABLE = mọi ghi chú của thuốc không nói về bệnh (chỉ áp cho trạm y tế xã, phòng khám đa khoa, bệnh viện hạng III, IV; chỉ giới hạn hạng
 * bệnh viện, tỷ lệ thanh toán, tên được thanh toán, đường tiêm bị loại trừ); NONE = có điều kiện theo bệnh nhưng chưa kiểm.
 */
const TT20_HAS_OWN_RULE = (k: string) => DRUG_ICD.some((r) => !!r.allow?.length && r.test.test(k)) || NEED_RULES.some((r) => r.test(k));
export function drugIcdCoverage(d: { active: string; brands?: string[]; routes: { route?: string; hits: { list: string; stt: number; note?: string }[] }[] }): "RULE" | "NOT_APPLICABLE" | "NONE" {
  const routeText = d.routes.map((r) => r.route ?? "").join(" ");
  const keys = [d.active, ...(d.brands ?? [])].map((n) => withDrugBrandAliases(normHeader(`${n} ${routeText}`))).filter(Boolean);
  if (keys.some((k) => TT20_HAS_OWN_RULE(k))) return "RULE";
  const hits = d.routes.flatMap((r) => r.hits);
  if (hits.some((h) => PAY_ICD[h.list]?.has(h.stt))) return "RULE";
  if (hits.length && hits.every((h) => (h.list === "TT20" && TT20_NOT_FOR_HOSPITAL.has(h.stt)) || (h.note && payNoteNotAboutDiagnosis(h.note)))) return "NOT_APPLICABLE";
  return "NONE";
}

/** Prescribed outpatient exposure only. SO_NGAY_DUNG_THUOC is not actual administration.
 * Never infer an inpatient exposure window from quantity or duration; never span encounters here.
 */
function prescribedInteractionWindow(l: ReviewLine): { start: number; end: number } | null {
  if (!["EXAM", "OUTPATIENT", "CHRONIC_VISIT", "MEDICATION_ONLY"].includes(visitKind(l.visit_type))) return null;
  if (!l.order_date || !/^\d{4}-\d{2}-\d{2}/.test(l.order_date)) return null;
  const day = l.order_date.slice(0, 10);
  const start = dayNum(day);
  if (!Number.isFinite(start) || new Date(start * 86400000).toISOString().slice(0, 10) !== day) return null;
  const days = l.drug_days;
  if (typeof days !== "number" || !Number.isSafeInteger(days) || days < 1 || days > 366) return null;
  return { start, end: start + days - 1 };
}
function prescribedInteractionOverlap(a: ReviewLine, b: ReviewLine): boolean | null {
  const x = prescribedInteractionWindow(a), y = prescribedInteractionWindow(b);
  return x && y ? x.start <= y.end && y.start <= x.end : null;
}

// NGAY_TH_YL is a recorded execution date, not proof of administration or simultaneous dosing.
function executionDay(l: ReviewLine): string | null {
  const day = (l.exec_at ?? l.exec_date ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const n = dayNum(day);
  return Number.isFinite(n) && new Date(n * 86400000).toISOString().slice(0, 10) === day ? day : null;
}
function sameExecutionDay(a: ReviewLine, b: ReviewLine): boolean {
  const x = executionDay(a), y = executionDay(b);
  return !!x && x === y;
}
export function interactionPatientKey(l: ReviewLine): string | null {
  const p = (l.patient_code ?? "").trim().toLowerCase();
  return p && !/^(0+|unknown|null|undefined|n\/a|-)$/.test(p) ? p : null;
}
const normalizeInteractionAliases = (s: string): string => s.replace(/\berytromycin\b/g, "erythromycin").replace(/\bhaloperidon\b/g, "haloperidol");
function checkInteractionGroup(groupLines: ReviewLine[], ingredientIndex: Map<string, string | null>, R: EvidenceRecorder, out: FindingDraft[], crossOnly: boolean): void {
    const interactionLines = groupLines.flatMap(l => {
      const original = normalizeInteractionAliases(norm(l));
      const group = maNhomKind(l.group_code);
      if (group !== "UNKNOWN" && group !== "DRUG") return [];
      if (!isDrugLine(original, l)) return [];
      const keys = [l.drug_facility_code, l.item_code].map(v => (v ?? "").trim().toLowerCase()).filter(Boolean);
      const mapped = keys.filter(k => ingredientIndex.has(k)).map(k => ingredientIndex.get(k));
      const distinct = new Set(mapped.filter((v): v is string => typeof v === "string"));
      if (mapped.includes(null) || distinct.size > 1) {
        R.noData("DRUG_SAFETY_PAIR", "Mã thuốc có hoạt chất mâu thuẫn hoặc chưa xác định trong danh mục");
        return original ? [{ l, k: original }] : [];
      }
      const ingredient = [...distinct][0];
      const k = normalizeInteractionAliases(ingredient || original);
      if (!k) return [];
      if (!l.order_date && (ingredient || group === "DRUG")) R.noData("DRUG_SAFETY_PAIR", "Thiếu ngày y lệnh");
      if (group === "DRUG" && !ingredient && !mapped.length) R.noData("DRUG_SAFETY_PAIR", "Chưa ánh xạ được mã thuốc sang hoạt chất; chỉ đối chiếu tên gốc");
      return [{ l, k }];
    });
    const drugBlob = interactionLines.map((x) => x.k).join(" | ");
    for (const p of ALL_DRUG_PAIRS) {
      if (!drugBlob.includes(p.a[0]) || !drugBlob.includes(p.b[0])) continue;
      const A = interactionLines.filter((x) => hasDrug(x.k, p.a)); const B = interactionLines.filter((x) => hasDrug(x.k, p.b));
      for (const y of B) {
        if (!y.l.order_date && !executionDay(y.l)) { R.noData("DRUG_SAFETY_PAIR", "Thiếu ngày y lệnh để xét dùng cùng ngày"); continue; }
        R.ok("DRUG_SAFETY_PAIR");
        const candidates = A.filter(c => c.l !== y.l && (crossOnly ? c.l.case_ref.toLowerCase() !== y.l.case_ref.toLowerCase() : c.l.case_ref.toLowerCase() === y.l.case_ref.toLowerCase()));
        const same = crossOnly ? undefined : candidates.find(c => sameDay(c.l, y.l));
        const actual = candidates.find(c => sameExecutionDay(c.l, y.l));
        const x = actual ?? same ?? candidates.find(c => prescribedInteractionOverlap(c.l, y.l) === true);
        if (!x) {
          if (candidates.some(c => prescribedInteractionOverlap(c.l, y.l) === null)) R.noData("DRUG_SAFETY_PAIR", "Khác ngày y lệnh: thiếu khoảng ngày dùng thuốc ngoại trú đáng tin cậy; chưa đánh giá được giao nhau");
          continue;
        }
        const timing = actual ? "có ngày thực hiện y lệnh trùng nhau (cần xác nhận hồ sơ dùng thuốc)" : same ? "cùng ngày y lệnh" : "có khoảng ngày kê dùng ngoại trú giao nhau (chưa xác nhận dùng thực tế)";
        const basis = p.stt ? `QĐ 5948/QĐ-BYT Bảng 3.1 STT ${p.stt}` : "Phụ lục 3 cảnh báo tương tác thuốc";
        const why = p.why ? ` Hậu quả: ${p.why}` : "";
        const finding = p.cond
          ? mk(y.l, "DRUG_SAFETY_PAIR", "MEDIUM", `${p.b.join(" + ")} ${timing} với ${x.l.item_name ?? p.a.join(" + ")}: cặp chỉ chống chỉ định trong một số trường hợp cụ thể (bệnh nhân/chỉ định/đường dùng) — đối chiếu hồ sơ.${why} Cơ sở: ${basis}.`, null)
          : mk(y.l, "DRUG_SAFETY_PAIR", same && !crossOnly ? "HIGH" : "MEDIUM", `${p.b.join(" + ")} ${timing} với ${x.l.item_name ?? p.a.join(" + ")}: cặp chống chỉ định phối hợp.${why} Cơ sở: ${basis}.`, null);
        out.push(crossOnly ? { ...finding, cross: true } : finding);
      }
    }

}
/** Within the supplied file only; never infer identity from name, card or encounter ID. */
export function runCrossEncounterInteractionChecks(lines: ReviewLine[], rec?: EvidenceRecorder, items: readonly InteractionCatalogItem[] = []): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran("DRUG_SAFETY_PAIR");
  const index = buildInteractionIngredientIndex(items);
  const groups = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    const key = interactionPatientKey(l);
    if (!key) {
      if (isDrugGroup(l.group_code)) R.noData("DRUG_SAFETY_PAIR", "Thiếu mã người bệnh để đối chiếu liên lượt");
      continue;
    }
    const g = groups.get(key) ?? [];
    g.push(l); groups.set(key, g);
  }
  const out: FindingDraft[] = [];
  for (const g of groups.values()) {
    if (new Set(g.map(l => l.case_ref.toLowerCase())).size > 1) checkInteractionGroup(g, index, R, out, true);
  }
  const uniq = new Map<string, FindingDraft>();
  for (const f of out) {
    const key = f.line_id ?? `${f.case_ref}|${f.item_code}|${f.order_date ?? ""}`;
    if (!uniq.has(key)) uniq.set(key, f);
  }
  return [...uniq.values()];
}

/**
 * Procalcitonin (VBHN 17 DM1 mục 12): tối đa 01 lần/24 giờ (sốc nhiễm trùng) hoặc 01 lần/48 giờ (nhiễm trùng nặng) khi theo dõi đáp ứng điều trị.
 * Xét THEO NGƯỜI BỆNH (qua mọi hồ sơ: chuyển viện, nội–ngoại trú, nhiều đợt); dòng thiếu mã người bệnh chỉ xét trong hồ sơ của nó. Thuộc họ cross `interval`.
 */
function procalcitoninChecks(all: ReviewLine[], R: EvidenceRecorder, out: FindingDraft[], caseHasShock: (l: ReviewLine) => boolean): void {
  const groups = new Map<string, { l: ReviewLine; k: string }[]>();
  for (const l of all) { const k = norm(l); if (!k || !/procalcitonin/.test(k)) continue; const p = (l.patient_code ?? "").trim().toLowerCase(); const gk = p ? `p|${p}` : `c|${l.case_ref.toLowerCase()}`; (groups.get(gk) ?? groups.set(gk, []).get(gk)!).push({ l, k }); }
  for (const keyed of groups.values()) {
    // Procalcitonin: tối đa 01 lần/24 giờ (sốc nhiễm trùng) hoặc 01 lần/48 giờ (nhiễm trùng nặng). KHÔNG mặc định số lượng = 1 khi thiếu; không suy giờ khi chỉ có ngày.
  // (a) Cùng ngày y lệnh có tổng số lượng (chỉ các dòng CÓ số lượng) > 1 → vượt chắc chắn cả hai mức.
  // (b) Hai lần có giờ y lệnh: cách < 24 giờ → vượt cả hai mức; 24–<48 giờ → chỉ vượt nếu là nhiễm trùng nặng (không có mã sốc nhiễm trùng R57.2) → cần đối chiếu.
  {
    // Giờ dùng để tính 24/48 giờ: giờ THỰC HIỆN khi mọi dòng PCT có đủ; nếu không dùng giờ Y LỆNH cho mọi dòng (không trộn hai loại giờ). Dòng chỉ có ngày (không giờ) ở ngày liền kề dòng khác KHÔNG xác định được khoảng 24/48 giờ → chưa đánh giá được, không coi là đạt.
    const pctAll = keyed.filter((x) => /procalcitonin/.test(x.k));
    const withDay = pctAll.filter((x) => x.l.order_date);
    const hasExecAll = withDay.length > 0 && withDay.every((x) => hourStamp(x.l.exec_at) !== null);
    const hourOf = (l: ReviewLine) => hourStamp(hasExecAll ? l.exec_at : l.order_at);
    const dayN = (d: string) => Math.floor(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) / 86_400_000);
    for (const x of pctAll) {
      if (!x.l.order_date) R.noData("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "Thiếu ngày y lệnh");
      else if (x.l.quantity === null || x.l.quantity === undefined) R.noData("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "Thiếu số lượng (chỉ xét theo giờ nếu có)");
      else if (hourOf(x.l) === null && withDay.some((y) => y.l !== x.l && Number.isFinite(dayN(y.l.order_date!)) && Math.abs(dayN(y.l.order_date!) - dayN(x.l.order_date!)) >= 1 && Math.abs(dayN(y.l.order_date!) - dayN(x.l.order_date!)) <= 2)) R.noData("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "Thiếu giờ thực hiện/giờ y lệnh: khoảng cách 24/48 giờ giữa các ngày liền kề chưa đánh giá được");
      else R.ok("LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
    }
  }
  const pctLines = keyed.filter((x) => /procalcitonin/.test(x.k) && x.l.order_date);
  if (pctLines.length) {
    const byDay = new Map<string, ReviewLine[]>();
    for (const { l } of pctLines) if (l.quantity !== null && l.quantity !== undefined) byDay.set(l.order_date!, [...(byDay.get(l.order_date!) ?? []), l]);
    for (const [day, ls] of byDay) { const qty = ls.reduce((n, l) => n + (l.quantity as number), 0); if (qty > 1 + 1e-9) for (const e of excessByLine(ls, 1)) out.push(mk(e.l, "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "LOW", `Procalcitonin ${qty} lần trong ngày y lệnh ${day}; TT39/2024 giới hạn 24/48 giờ khi theo dõi đáp ứng điều trị. Cần xác minh mục đích, thời điểm thực hiện, lâm sàng và chuyển tiếp; chưa xác định tiền.`, null)); }
    // Quy định tính theo thời điểm THỰC HIỆN: dùng giờ thực hiện khi MỌI dòng có; nếu không, dùng giờ y lệnh cho mọi dòng (không trộn hai loại giờ) và ghi rõ trong diễn giải.
    const useExec = pctLines.every((x) => hourStamp(x.l.exec_at) !== null);
    const basisTxt = useExec ? "giờ thực hiện" : "giờ y lệnh (file không đủ giờ thực hiện)";
    const resultTxt = (l: ReviewLine) => (l.result_value !== null && l.result_value !== undefined ? ` Kết quả ghi nhận ${l.result_value}; file không có giá trị tham chiếu nên chưa đánh giá điều kiện “PCT ≤ 2 lần giá trị tham chiếu và hết dấu hiệu chỉ định”.` : " Chưa có kết quả/giá trị tham chiếu nên chưa đánh giá điều kiện “PCT ≤ 2 lần giá trị tham chiếu”.");
    const timed = pctLines.map((x) => ({ l: x.l, t: hourStamp(useExec ? x.l.exec_at : x.l.order_at) })).filter((x): x is { l: ReviewLine; t: number } => x.t !== null).sort((p, q) => p.t - q.t);
    const shockFor = (x: ReviewLine, y: ReviewLine) => caseHasShock(x) || caseHasShock(y); // sốc nhiễm trùng (R57.2/R65.2) ở hồ sơ của một trong hai lần; "nhiễm trùng nặng" không suy được từ ICD → cần hồ sơ
    const flagged = new Set<string>();
    for (let i = 1; i < timed.length; i++) {
      const gapH = (timed[i].t - timed[i - 1].t) / 3600000;
      if (gapH <= 0 || byDay.size && flagged.has(timed[i].l.order_date!) ) continue;
      if (gapH < 24) { flagged.add(timed[i].l.order_date!); if ((byDay.get(timed[i].l.order_date!) ?? []).reduce((n, l) => n + (l.quantity as number), 0) > 1) continue; out.push(mk(timed[i].l, "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "LOW", `Procalcitonin cách lần trước ${gapH.toFixed(1)} giờ (theo ${basisTxt}). Cần xác minh mục đích theo dõi điều trị và chuyển tiếp TT39/2024; chưa xác định tiền.${resultTxt(timed[i].l)}`, null)); }
      else if (gapH < 48 && !shockFor(timed[i].l, timed[i - 1].l)) out.push(mk(timed[i].l, "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY", "LOW", `Procalcitonin lần này cách lần trước ${gapH.toFixed(1)} giờ (24–48 giờ): đạt nếu sốc nhiễm trùng (01 lần/24 giờ), vượt nếu nhiễm trùng nặng (01 lần/48 giờ). Ca không có mã sốc nhiễm trùng R57.2 — cần đối chiếu tình trạng lâm sàng và mục đích theo dõi điều trị; hệ thống không kết luận xuất toán (khoảng cách theo ${basisTxt}).${resultTxt(timed[i].l)}`, null));
    }
  }

  }
}


export function runLabDrugChecks(lines: ReviewLine[], rec?: EvidenceRecorder, interactionItems: readonly InteractionCatalogItem[] = []): FindingDraft[] {
  const out: FindingDraft[] = [];
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(LAB_DRUG_RULE_CODES), "DRUG_SAFETY_ICD", "DRUG_SAFETY_AGE", "DRUG_SAFETY_PAIR");
  const ingredientIndex = buildInteractionIngredientIndex(interactionItems);
  const drugCatalog = buildDrugCatalogIndex(interactionItems);
  const catalogOf = (l: ReviewLine): DrugCatalogEntry | null => { for (const c of [l.drug_facility_code, l.item_code]) { const e = drugCatalog.get((c ?? "").trim().toLowerCase()); if (e) return e; } return null; };
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }

  for (const g of byCase.values()) {
    const keyed = g.map((l) => ({ l, k: norm(l) })).filter((x) => x.k);
    const names = keyed.map((x) => x.k);
    const codes = [...new Set(g.flatMap(icdListOf))];

    // Cặp dịch vụ/thuốc không thanh toán đồng thời.
    for (const rule of LAB_DRUG_PAIRS) {
      const A = keyed.filter((x) => rule.a(x.k)); const B = keyed.filter((x) => rule.b(x.k));
      if (!A.length || !B.length) continue;
      for (const y of B) {
        if (!y.l.order_date) { R.noData(`LAB_PAIR_${rule.id}`, "Thiếu ngày y lệnh để xác định cùng ngày"); continue; }
        R.ok(`LAB_PAIR_${rule.id}`);
        const x = A.find((c) => c.l !== y.l && (LAB_V21_ORDER_DAY.has(rule.id) ? sameOrderDay : sameDoneDay)(c.l, y.l) && (PAIR_EXTRA[rule.id]?.(c.k, y.k) ?? true)); if (!x) continue;
        const dropB = rule.drop === "b" || (rule.drop === "cheaper" && (amountOf(y.l) ?? 0) <= (amountOf(x.l) ?? 0));
        const [keep, drop] = dropB ? [x.l, y.l] : [y.l, x.l];
        out.push(mk(drop, `LAB_PAIR_${rule.id}`, PAIR_RISK[rule.id] ?? "MEDIUM", `${rule.label}: có ${keep.item_code}${keep.item_name ? ` (${keep.item_name})` : ""} cùng ngày y lệnh ${drop.order_date}. Chưa chứng minh cùng lần thực hiện, cơ cấu giá và ngoại lệ; chỉ cảnh báo đối chiếu, chưa xác định tiền. Nguồn tham khảo: ${rule.basis}.`, null));
      }
    }

    // LDL cùng 3 xét nghiệm mỡ máu còn lại; globulin cùng protein và albumin (cùng ngày).
    for (const [pc, re] of PANEL_SUBJECT) for (const x of keyed) if (re.test(x.k)) { if (x.l.order_date) R.ok(pc); else R.noData(pc, "Thiếu ngày y lệnh để xét cùng ngày"); }
    const daysOf = new Set(keyed.map((x) => x.l.order_date).filter((x): x is string => !!x));
    for (const day of daysOf) {
      const d = keyed.filter((x) => (x.l.order_date ?? "") === day);
      const has = (r: RegExp) => d.some((x) => r.test(x.k));
      if (has(/cholesterol toan phan/) && has(/triglycerid/) && has(/\bhdl\b/)) for (const x of d.filter((y) => /\bldl\b/.test(y.k))) out.push(mk(x.l, "LAB_LDL_WITH_LIPID_PANEL", "LOW", `LDL cùng ngày${day ? ` ${day}` : ""} với cholesterol toàn phần, triglycerid, HDL: LDL có thể được tính toán hoặc định lượng trực tiếp. Cần đối chiếu phương pháp thực hiện, danh mục giá áp dụng và hồ sơ; chưa xác định tiền.`, null));
      if (has(/(protein toan phan|dinh luong protein)/) && has(/albumin/)) for (const x of d.filter((y) => /globulin/.test(y.k))) out.push(mk(x.l, "LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN", "LOW", `Globulin cùng ngày${day ? ` ${day}` : ""} với protein toàn phần và albumin: Globulin có thể được tính toán. Cần đối chiếu phương pháp thực hiện, danh mục giá áp dụng và hồ sơ; chưa xác định tiền.`, null));
      if (has(/bilirubin toan phan/) && has(/bilirubin truc tiep/)) for (const x of d.filter((y) => /bilirubin gian tiep/.test(y.k))) out.push(mk(x.l, "LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT", "LOW", `Bilirubin gián tiếp cùng ngày${day ? ` ${day}` : ""} với bilirubin toàn phần và trực tiếp: Bilirubin gián tiếp có thể được tính toán. Cần đối chiếu phương pháp thực hiện, danh mục giá áp dụng và hồ sơ; chưa xác định tiền.`, null));
      if (has(/pro ?calcitonin/)) for (const x of d.filter((y) => /\bcrp\b|c reactive/.test(y.k) && !/procalcitonin|pro calcitonin/.test(y.k))) out.push(mk(x.l, "LAB_CRP_WITH_PROCALCITONIN", "LOW", `CRP/CRPhs cùng ngày${day ? ` ${day}` : ""} với Procalcitonin. TT39/2024 quy định điều kiện riêng; đối chiếu mục đích, thời điểm, lâm sàng và chuyển tiếp. Không kết luận giảm trừ từ việc cùng ngày.`, null));
      if (has(/albumin/) && has(/(globulin|protein toan phan|dinh luong protein)/)) for (const x of d.filter((y) => /(\bty le a g\b|\ba g\b)/.test(y.k) && !/albumin|globulin/.test(y.k))) out.push(mk(x.l, "LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN", "LOW", `Tỷ lệ A/G cùng ngày${day ? ` ${day}` : ""} với albumin và globulin/protein toàn phần: Tỷ lệ A/G có thể được tính toán. Cần đối chiếu phương pháp thực hiện, danh mục giá áp dụng và hồ sơ; chưa xác định tiền.`, null));
    }

    // AFB > 2 lần/ngày.
    for (const { l, k } of keyed) if (/(\bafb\b|khang acid|ziehl)/.test(k)) { if (!l.order_date) R.noData("LAB_AFB_OVER_2_PER_DAY", "Thiếu ngày y lệnh"); else if (qtyOf(l) === null) R.noData("LAB_AFB_OVER_2_PER_DAY", "Thiếu số lượng"); else R.ok("LAB_AFB_OVER_2_PER_DAY"); }
    const afb = new Map<string, ReviewLine[]>();
    for (const { l, k } of keyed) if (l.order_date && qtyOf(l) !== null && /(\bafb\b|khang acid|ziehl)/.test(k)) afb.set(l.order_date ?? "", [...(afb.get(l.order_date ?? "") ?? []), l]);
    for (const [day, ls] of afb) { const qty = qtyKnown(ls).sum; if (qty > 2 + 1e-9) for (const e of excessByLine(ls, 2)) out.push(mk(e.l, "LAB_AFB_OVER_2_PER_DAY", "LOW", `Xét nghiệm AFB ${qty} lần${day ? ` trong ngày ${day}` : ""}; vượt mốc sàng lọc 2 lần/ngày. Chưa xác minh căn cứ giới hạn thanh toán; đối chiếu mẫu bệnh phẩm và hồ sơ.`, null)); }

    // Thuốc có tỷ lệ thanh toán quy định (TT 20/2022/TT-BYT): albumin 70%, acid amin + glucose + lipid (đạm 3 ngăn) 50%, glutathion 50%.
    for (const x of keyed) {
      const capDef = PAY_RATIO_CAPS.find((c) => c.re.test(x.k));
      if (!capDef || maNhomKind(x.l.group_code) !== (capDef.kind ?? "DRUG")) continue;
      if (capDef.tt24) { const v = tt24Applicability(x.l); if (v.applies === null) { R.noData("DRUG_PAY_RATIO_OVER_CAP", `${capDef.name}: không xác định được phiên bản TT 24/2025 áp dụng`); continue; } if (!v.applies) continue; }
      const capVal = capDef.capFor ? capDef.capFor(codes) : capDef.cap;
      if (capVal === null) { R.noData("DRUG_PAY_RATIO_OVER_CAP", `${capDef.name}: mức tối đa phụ thuộc chẩn đoán, ca không thuộc nhóm bị giới hạn`); continue; }
      const cap = { ...capDef, cap: capVal };
      const r = x.l.pay_ratio;
      if (typeof r !== "number" || !Number.isFinite(r) || r < 0 || r > 100) { R.noData("DRUG_PAY_RATIO_OVER_CAP", "Dòng thuốc thiếu hoặc sai tỷ lệ thanh toán"); continue; }
      R.ok("DRUG_PAY_RATIO_OVER_CAP");
      if (r > cap.cap) out.push(mk(x.l, "DRUG_PAY_RATIO_OVER_CAP", "MEDIUM", `${cap.name} thanh toán ${r}%, quy định tối đa ${cap.cap}% (${cap.basis}); điều kiện chỉ định vẫn cần đối chiếu hồ sơ.${PAY_RATIO_TRANSITIONAL.test(x.k) ? " Lưu ý chuyển tiếp (VBHN 15 Điều 8 khoản 2, đã đọc ảnh trang gốc): người bệnh ung thư dùng erlotinib, gefitinib, sorafenib (gan, thận), doxorubicin liposome từ trước 01/01/2015, hoặc everolimus, paclitaxel liposome/polymeric micelle từ trước 01/01/2019 và còn dùng thì tiếp tục được thanh toán theo tỷ lệ cũ (100% hoặc theo TT 40/2014) — file không có ngày bắt đầu điều trị nên cần đối chiếu hồ sơ, không kết luận chênh lệch." : ""}`, null));
    }
    // Meglumin natri succinat (Reamberin): đợt điều trị tối đa 11 ngày (HDSD) — ngày y lệnh thứ 12 trở đi trong cùng ca.
    for (const x of keyed) if (/(meglumin natri succinat|reamberin)/.test(x.k)) { if (x.l.order_date) R.ok("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS"); else R.noData("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS", "Thiếu ngày y lệnh"); }
    const meg = keyed.filter((x) => x.l.order_date && /(meglumin natri succinat|reamberin)/.test(x.k));
    if (meg.length) {
      const days = [...new Set(meg.map((x) => x.l.order_date!))].sort();
      if (days.length > 11) {
        const late = new Set(days.slice(11)); const lateLines = meg.filter((x) => late.has(x.l.order_date!));
        for (const x of lateLines) out.push(mk(x.l, "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS", "MEDIUM", `Meglumin natri succinat dùng ${days.length} ngày y lệnh khác nhau; hướng dẫn sử dụng tối đa 11 ngày. Ngày y lệnh ${x.l.order_date ?? "?"} nằm trong các ngày từ thứ 12. Căn cứ là hướng dẫn sử dụng, không phải điều kiện thanh toán BHYT: CẦN ĐỐI CHIẾU hồ sơ, không tính tiền.`, null));
      }
    }

    // Hút dẫn lưu khoang màng phổi áp lực âm liên tục: đã tính đủ 24 giờ → tối đa 1 lần/ngày y lệnh.
    for (const { l, k } of keyed) if (/hut dan luu khoang mang phoi.*(ap luc am|lien tuc)/.test(k)) { if (l.order_date && qtyOf(l) === null) R.noData("DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY", "Thiếu số lượng"); else if (l.order_date) R.ok("DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY"); else R.noData("DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY", "Thiếu ngày y lệnh"); }
    const pleural = new Map<string, ReviewLine[]>();
    for (const { l, k } of keyed) if (l.order_date && qtyOf(l) !== null && /hut dan luu khoang mang phoi.*(ap luc am|lien tuc)/.test(k)) pleural.set(l.order_date, [...(pleural.get(l.order_date) ?? []), l]);
    for (const [day, ls] of pleural) { const qty = qtyKnown(ls).sum; if (qty > 1 + 1e-9) for (const e of excessByLine(ls, 1)) out.push(mk(e.l, "DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY", "MEDIUM", `Hút dẫn lưu màng phổi áp lực âm liên tục ${qty} lần trong ngày y lệnh ${day}; dịch vụ đã tính đủ chi phí 24 giờ. ${EXCESS_NOTE}`, e.amount)); }

    // Hút đờm ống thông kín: (a) không có thở máy/NKQ/mở khí quản trong ca; (b) số lượng > tổng ngày giường / 3.
    const closed = keyed.filter((x) => /hut dom.*(ong thong kin|catheter kin|ong noi khi quan|canuyn)/.test(x.k) && /kin/.test(x.k));
    if (closed.length) {
      // Bộ quy tắc v2.1: cùng MA_LK và cùng ngày y lệnh (NGAY_YL) phải có thở máy / đặt nội khí quản / mở khí quản.
      // Tiền đúng theo đặc tả là phần chênh so với giá hút đờm thường; dữ liệu chưa có giá hút đờm thường nên chỉ cảnh báo, không tính tiền.
      const airwayDays = new Set(keyed.filter((x) => /(tho may|dat noi khi quan|mo khi quan)/.test(x.k) && !/hut dom/.test(x.k)).map((x) => (x.l.order_date ?? "").slice(0, 10)).filter(Boolean));
      for (const c of closed) {
        const day = (c.l.order_date ?? "").slice(0, 10);
        if (!day) { R.noData("DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE", "Thiếu ngày y lệnh để xét cùng ngày"); continue; }
        R.ok("DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE");
        if (!airwayDays.has(day)) out.push(mk(c.l, "DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE", "LOW", `Hút đờm ống thông kín ngày y lệnh ${day} nhưng cùng ngày không có thở máy, đặt nội khí quản hoặc mở khí quản. Nếu đúng là không có, chỉ giảm trừ phần chênh so với giá hút đờm thông thường (không từ chối cả dòng); chưa có giá hút đờm thường để tính nên chỉ cảnh báo, không tính tiền.`, null));
      }
      const bedLinesC = g.filter((l) => l.group_code && isBedGroup(l.group_code));
      const qtyKnown = bedLinesC.every((l) => l.quantity !== null && l.quantity !== undefined) && closed.every((x) => x.l.quantity !== null && x.l.quantity !== undefined); // thiếu số lượng → không kết luận
      const bedDays = bedLinesC.reduce((n, l) => n + (l.quantity ?? 0), 0);
      const nClosed = closed.reduce((n, x) => n + (x.l.quantity ?? 0), 0);
      // Định mức 01 ống thông/tối thiểu 03 ngày: ngày lẻ (chưa đủ chu kỳ 3 ngày) vẫn cần 1 ống → số ống tối đa = ceil(số ngày/3). Số ngày dùng cận trên = max(tổng ngày giường, số ngày theo giờ vào–ra viện nếu có):
      // cách này không báo khi ngày giường ghi thiếu/lẻ. Ngoại lệ thay ống theo chỉ định (tắc đờm, hỏng, nhiễm khuẩn) và thời gian dùng thực tế KHÔNG có trong file → chỉ cảnh báo đối chiếu, KHÔNG tính tiền.
      const hrs = hoursBetween(closed[0].l.admit_at ?? g.find((l) => l.admit_at)?.admit_at, closed[0].l.discharge_at ?? g.find((l) => l.discharge_at)?.discharge_at);
      const upperDays = Math.max(bedDays, hrs !== null ? hrs / 24 : 0);
      const allowed = Math.ceil(upperDays / 3 - 1e-9);
      if (qtyKnown && upperDays > 0) R.ok("DVKT_CLOSED_SUCTION_OVER_BED_DAYS"); else R.noData("DVKT_CLOSED_SUCTION_OVER_BED_DAYS", !qtyKnown ? "Thiếu số lượng ngày giường hoặc ống thông" : "Không xác định được số ngày nằm (ngày giường hoặc giờ vào/ra viện)");
      if (qtyKnown && upperDays > 0 && nClosed > allowed + 1e-9) out.push(mk(closed[closed.length - 1].l, "DVKT_CLOSED_SUCTION_OVER_BED_DAYS", "LOW", `Hút đờm ống thông kín ${nClosed} lần, nhiều hơn số ống tối đa ${allowed} (= làm tròn lên của ${upperDays.toFixed(1)} ngày/3; định mức 01 ống thông/tối thiểu 03 ngày). Chưa đủ căn cứ kết luận vượt định mức hoặc tính tiền: cần thời gian sử dụng thực tế và chỉ định thay ống (tắc đờm, hỏng, nhiễm khuẩn).`, null));
    }

    // Kim luồn: 01 cái/ngày dùng thuốc tiêm truyền. Cận trên chắc chắn = số ngày có bất kỳ dòng thuốc hoặc ngày giường; không có dữ liệu ngày → không kết luận.
    const catheters = keyed.filter((x) => /kim luon/.test(x.k));
    if (catheters.length && !catheters.every((x) => x.l.quantity !== null && x.l.quantity !== undefined)) R.noData("VTYT_IV_CATHETER_OVER_DAYS", "Thiếu số lượng kim luồn");
    if (catheters.length && catheters.every((x) => x.l.quantity !== null && x.l.quantity !== undefined)) {
      const nCath = catheters.reduce((n, x) => n + (x.l.quantity as number), 0);
      const bedL = g.filter((l) => l.group_code && isBedGroup(l.group_code));
      const drugDays = new Set(g.filter((l) => l.order_date && isDrugGroup(l.group_code)).map((l) => l.order_date!));
      const bedDaysSum = bedL.every((l) => l.quantity !== null && l.quantity !== undefined) ? bedL.reduce((n, l) => n + (l.quantity as number), 0) : Infinity;
      const unionDays = new Set([...drugDays, ...bedL.filter((l) => l.order_date).map((l) => l.order_date!)]).size;
      // Dòng ngày giường có thể gộp nhiều ngày trong một dòng → cận trên số ngày = max(số ngày y lệnh có thuốc hoặc giường, tổng số lượng ngày giường).
      const upper = Math.max(unionDays, Number.isFinite(bedDaysSum) ? bedDaysSum : 0);
      if (upper > 0 && Number.isFinite(bedDaysSum)) R.ok("VTYT_IV_CATHETER_OVER_DAYS"); else R.noData("VTYT_IV_CATHETER_OVER_DAYS", "Thiếu số lượng ngày giường nên không có cận trên số ngày dùng");
      if (upper > 0 && Number.isFinite(bedDaysSum) && nCath > upper + 1e-9) out.push(mk(catheters[catheters.length - 1].l, "VTYT_IV_CATHETER_OVER_DAYS", "LOW", `Kim luồn ${nCath} cái, nhiều hơn cận trên ${upper} ngày dùng thuốc/giường của đợt (mức 01 cái/ngày dùng thuốc tiêm truyền). Chưa đủ căn cứ tính tiền: ngoại lệ thay kim theo chỉ định (tắc, viêm tĩnh mạch, ngoại vi) và số ngày tiêm truyền thực tế cần đối chiếu hồ sơ.`, null));
    }

    // Phản ứng hòa hợp ≤ số túi máu.
    const cross = keyed.filter((x) => /phan ung hoa hop/.test(x.k) && /(22|nuoc muoi)/.test(x.k));
    const blood = keyed.filter((x) => /^(truyen )?(khoi hong cau|mau toan phan|khoi tieu cau|huyet tuong|che pham mau)|^truyen mau/.test(x.k));
    if (cross.length && !blood.length) R.noData("LAB_CROSSMATCH_OVER_UNITS", "Không có dòng máu/chế phẩm máu trong ca để đối chiếu số đơn vị");
    if (cross.length && blood.length) {
      // Số lần hòa hợp: cận dưới (dòng thiếu số lượng không đếm). Số đơn vị máu phải ĐỦ dữ liệu: thiếu số lượng ở bất kỳ dòng máu nào thì không thể kết luận "vượt số túi".
      const nCross = cross.reduce((n, x) => n + (qtyOf(x.l) ?? 0), 0); const bloodUnknown = blood.some((x) => qtyOf(x.l) === null); const nBlood = blood.reduce((n, x) => n + (qtyOf(x.l) ?? 0), 0);
      if (bloodUnknown) R.noData("LAB_CROSSMATCH_OVER_UNITS", "Dòng máu/chế phẩm máu thiếu số lượng"); else R.ok("LAB_CROSSMATCH_OVER_UNITS");
      if (!bloodUnknown && nCross > nBlood + 1e-9) out.push(mk(cross[0].l, "LAB_CROSSMATCH_OVER_UNITS", "LOW", `Phản ứng hòa hợp ${nCross} lần, ghi nhận ${nBlood} đơn vị máu/chế phẩm trong ca. Đối chiếu phương pháp, chế phẩm, dự trù, cấp phát và xét nghiệm bổ sung theo Điều 43 khoản 5 TT26/2013; chưa xác định tiền.`, null));
    }

    // Thủy tinh thể nhân tạo > 2.
    const iol = keyed.filter((x) => /thuy tinh the nhan tao|^iol\b/.test(x.k));
    const nIol = iol.reduce((n, x) => n + (qtyOf(x.l) ?? 0), 0); // cận dưới: dòng thiếu số lượng không được đếm
    if (iol.length) R.ok("VTYT_IOL_OVER_EYES");
    if (iol.length && nIol > 2 + 1e-9) out.push(mk(iol[0].l, "VTYT_IOL_OVER_EYES", "MEDIUM", `Thủy tinh thể nhân tạo ${nIol} cái trong một đợt (mỗi mắt một cái). Chỉ cảnh báo đối chiếu, không tính tiền.`, null));

    // TT 15/2023: giá tối đa máu/chế phẩm máu (+ tối đa các khoản cộng thêm).
    for (const { l, k } of keyed) {
      if (/(gan tach|bat hoat|pool|bach cau|nat\b|xet nghiem)/.test(k)) continue;
      const def = BLOOD_MAX.find((b) => b.re.test(k)); if (!def) continue;
      const day = (l.order_date ?? l.discharge_date ?? "").slice(0, 10);
      if (!day) { R.noData("BLOOD_PRICE_OVER_MAX", "Thiếu ngày y lệnh/ra viện nên không xác định bảng giá tối đa áp dụng"); continue; }
      if (day < BLOOD_EFFECTIVE) continue;
      if (day >= BLOOD_SUPERSEDED_FROM) { R.noRef("BLOOD_PRICE_OVER_MAX", "QĐ 3833/QĐ-BYT (19/12/2024) thay mức giá tối đa Điều 3 TT 15/2023; chưa nạp bảng giá của QĐ 3833 (chưa đọc bản gốc)"); continue; }
      const m = def.by === "ml" ? k.match(/(\d+)\s*ml/) : k.match(/(\d+)\s*don vi/) ?? k.match(/(\d+)\s*(?:u\b|dv\b)/);
      const lim = m ? def.max[Number(m[1])] : undefined; if (!lim) { R.noData("BLOOD_PRICE_OVER_MAX", "Không đọc được thể tích/đơn vị từ tên chế phẩm"); continue; }
      const up = l.unit_price ?? (l.amount !== null && l.quantity ? l.amount / l.quantity : null);
      if (up === null) R.noData("BLOOD_PRICE_OVER_MAX", "Thiếu đơn giá"); else R.ok("BLOOD_PRICE_OVER_MAX");
      if (up !== null && up > lim + BLOOD_EXTRAS_MAX + 1e-9) out.push(mk(l, "BLOOD_PRICE_OVER_MAX", "MEDIUM", `Đơn giá ${up.toLocaleString("vi-VN")} đ vượt giá tối đa ${lim.toLocaleString("vi-VN")} đ + các khoản cộng thêm tối đa ${BLOOD_EXTRAS_MAX.toLocaleString("vi-VN")} đ (Điều 3 và Điều 3 khoản 10 TT 15/2023/TT-BYT). Cần đối chiếu: chi phí xét nghiệm bắt buộc tại Điều 3 khoản 10 điểm d và khoản 11 không bị giới hạn bởi mức cộng thêm này, nên chưa xác định số tiền giảm trừ.`, null));
    }

    // TT 24/2025 (STT 153 Phụ lục 01 cột 5): mức thanh toán tối đa thủy tinh thể nhân tạo 3.000.000 đ/cái từ 01/9/2025. Chỉ so SỐ QUỸ THANH TOÁN (T_BHTT) hoặc đơn giá BHYT:
    // giá mua/giá bệnh viện cao hơn mức này là hợp lệ, người bệnh chi trả phần chênh (VBHN 14 Điều 3 khoản 2 điểm a, Điều 4 khoản 1).
    for (const { l } of iol) {
      const ap = tt24Applicability(l);
      const q = l.quantity !== null && l.quantity > 0 ? l.quantity : null;
      const paidPerUnit = l.fund_paid !== null && l.fund_paid !== undefined && q ? l.fund_paid / q : l.unit_price_basis === "BH" && l.unit_price !== null ? l.unit_price : null;
      if (ap.applies === null) R.noData("VTYT_IOL_OVER_PRICE_CAP", ap.reason); else if (ap.applies) { if (paidPerUnit === null) R.noData("VTYT_IOL_OVER_PRICE_CAP", "Thiếu số quỹ thanh toán (T_BHTT) hoặc đơn giá BHYT: giá bệnh viện vượt 3.000.000 đ không phải sai phạm vì người bệnh chi trả phần chênh"); else R.ok("VTYT_IOL_OVER_PRICE_CAP"); }
      if (ap.applies === true && paidPerUnit !== null && paidPerUnit > IOL_PAY_CAP + 1) out.push(mk(l, "VTYT_IOL_OVER_PRICE_CAP", "MEDIUM", `Thủy tinh thể nhân tạo: quỹ thanh toán ${Math.round(paidPerUnit).toLocaleString("vi-VN")} đ/cái, vượt mức thanh toán tối đa ${IOL_PAY_CAP.toLocaleString("vi-VN")} đ/cái (STT 153 Phụ lục 01 cột 5, TT 24/2025/TT-BYT${ap.basis === "TRANSITION_STAY" ? ", áp dụng cả đợt điều trị theo Điều 3 khoản 2 vì ra viện từ 01/9/2025" : ""}). Phần giá mua vượt mức do người bệnh chi trả.`, q ? (paidPerUnit - IOL_PAY_CAP) * q : null));
    }

    // VBHN 14 Phụ lục 01 cột 5: mức thanh toán tối đa mỗi stent (STT 143–151, 158, 214, 279, 174a).
    for (const { l, k } of keyed) {
      if (/\b(nep|dai|bang|ho tro|chinh hinh|ong lot|ao)\b/.test(k) && /\bkhop\b/.test(k)) continue; // nẹp/đai/băng hỗ trợ khớp không phải khớp nhân tạo
      const def = STENT_PAY_CAPS.find((c) => c.re.test(k)); if (!def) continue;
      if (def.tt24) { const ap = tt24Applicability(l); if (ap.applies === null) { R.noData("VTYT_PL01_OVER_PAY_CAP", ap.reason); continue; } if (!ap.applies) continue; }
      const q = l.quantity !== null && l.quantity > 0 ? l.quantity : null;
      const paidPerUnit = l.fund_paid !== null && l.fund_paid !== undefined && q ? l.fund_paid / q : l.unit_price_basis === "BH" && l.unit_price !== null ? l.unit_price : null;
      if (paidPerUnit === null) { R.noData("VTYT_PL01_OVER_PAY_CAP", "Thiếu số quỹ thanh toán (T_BHTT) hoặc đơn giá BHYT (DON_GIA_BH): giá bệnh viện vượt mức không phải sai phạm vì người bệnh chi trả phần chênh"); continue; }
      R.ok("VTYT_PL01_OVER_PAY_CAP");
      if (paidPerUnit > def.cap + 1) out.push(mk(l, "VTYT_PL01_OVER_PAY_CAP", "MEDIUM", `${def.name} (Phụ lục 01 VBHN 14, STT ${def.stt}): quỹ thanh toán ${Math.round(paidPerUnit).toLocaleString("vi-VN")} đ/đơn vị, vượt mức tối đa ${def.cap.toLocaleString("vi-VN")} đ/đơn vị. Phần vượt trần là chi phí do người bệnh chi trả; đối chiếu số lượng, giá mua và từng lần đặt (stent thứ 2 trở đi áp mức riêng theo TT 24/2025).`, q ? (paidPerUnit - def.cap) * q : null));
    }

    // TT 24/2025: stent mạch vành phủ thuốc thứ 2 trở đi.
    const stents = keyed.filter((x) => /\bstent\b/.test(x.k) && /phu thuoc/.test(x.k) && /mach vanh/.test(x.k) && tt24Applicability(x.l).applies === true);
    if (stents.length) {
      // Cận trên số quỹ được thanh toán cho stent phủ thuốc trong MỘT lần sử dụng DVKT (cùng ngày): stent 1 ≤ 36 triệu (STT 144), stent 2 ≤ 18 triệu, stent 3–4 ≤ 12 triệu/cái, từ stent 5 không thanh toán (TT 24/2025 Điều 1 khoản 3 điểm b).
      // Chỉ kết luận (kèm tiền) khi MỌI dòng stent của nhóm ngày có số quỹ thanh toán (T_BHTT); số lần can thiệp khác ngày được xét riêng.
      const FIRST_CAP = 36_000_000;
      const maxPay = (n: number) => FIRST_CAP + STENT_NTH.slice(0, Math.max(0, Math.min(n, 4) - 1)).reduce((t, x) => t + x.cap, 0);
      const byDay = new Map<string, typeof stents>();
      let allKnown = true;
      for (const x of stents) {
        const d = (x.l.exec_date ?? x.l.order_date ?? "").slice(0, 10); const q = qtyOf(x.l);
        if (!d || q === null || !Number.isInteger(q) || q <= 0 || x.l.fund_paid === null || x.l.fund_paid === undefined) { allKnown = false; continue; }
        byDay.set(d, [...(byDay.get(d) ?? []), x]);
      }
      let flagged = false;
      if (allKnown) {
        R.ok("VTYT_STENT_MULTI_PAYMENT");
        for (const [d, xs] of byDay) {
          const n = xs.reduce((t, x) => t + (qtyOf(x.l) as number), 0); if (n < 2) continue;
          const paid = xs.reduce((t, x) => t + (x.l.fund_paid as number), 0); const lim = maxPay(n);
          if (paid > lim + 1) { flagged = true; out.push(mk(xs[0].l, "VTYT_STENT_MULTI_PAYMENT", "MEDIUM", `${n} stent mạch vành phủ thuốc ngày ${d}: quỹ thanh toán ${Math.round(paid).toLocaleString("vi-VN")} đ, vượt cận trên ${lim.toLocaleString("vi-VN")} đ (stent 1 ≤ 36 triệu; stent 2 ≤ 18 triệu; stent 3–4 ≤ 12 triệu/cái; từ stent 5 không thanh toán — TT 24/2025/TT-BYT Điều 1 khoản 3 điểm b). Cận trên tính theo mức trần, chưa theo giá mua (1/2, 1/3) nên có thể còn bỏ sót; coi cùng ngày là một lần sử dụng DVKT.`, paid - lim)); }
        }
      } else R.noData("VTYT_STENT_MULTI_PAYMENT", "Thiếu số quỹ thanh toán (T_BHTT), ngày hoặc số lượng của dòng stent nên không xác định từng lần đặt và số tiền");
      const count = stents.reduce((n, { l }) => { const q = qtyOf(l); return n + (q !== null && Number.isInteger(q) && q > 0 ? q : 0); }, 0);
      if (!allKnown && count >= 2 && !flagged) out.push(mk(stents[0].l, "VTYT_STENT_MULTI_PAYMENT", "LOW", `Có ít nhất ${count} stent ghi nhận trong đợt; cần xác định từng lần đặt stent mạch vành phủ thuốc. Theo TT24/2025, stent thứ 2 tối đa 1/2 giá mua (18 triệu), thứ 3–4 tối đa 1/3 (12 triệu/cái), từ thứ 5 không thanh toán trong cùng lần; không suy diễn từ tổng số trong đợt hoặc giá bệnh viện. Chưa xác định tiền giảm trừ.`, null));
    }

    // Dịch vụ cần bệnh/thuốc/dịch vụ đi kèm.
    for (const rule of NEED_RULES) for (const { l, k } of keyed) {
      if (!rule.test(k)) continue;
      if (rule.tt24) { const ap = tt24Applicability(l); if (ap.applies === null) { R.noData(`LAB_NEED_${rule.id}`, ap.reason); continue; } if (!ap.applies) continue; }
      // Quy tắc phụ thuộc ICD: ca không có ICD nào thì KHÔNG đủ dữ liệu để kết luận "không có chỉ định".
      if (!codes.length && ICD_NEED.has(rule.id)) { R.noData(`LAB_NEED_${rule.id}`, "Ca không có ICD nên không kết luận được chỉ định"); continue; }
      if (rule.id === "SCC_NOT_CERVIX_LUNG_CANCER") {
        const code = "LAB_NEED_" + rule.id;
        R.noData(code, "Cần mô bệnh học, mục đích xét nghiệm và phiên bản điều kiện thanh toán; ICD chỉ là chỉ báo");
        if (!rule.satisfied({ codes, names, line: l })) out.push(mk(l, code, "LOW", "SCC: chưa thấy ICD vị trí phù hợp trong dữ liệu nhập; đối chiếu mô bệnh học, mục đích và TT39/2024 DM2 mục 100. Không xác định tiền.", null));
        continue;
      }
      R.ok(`LAB_NEED_${rule.id}`);
      if (rule.satisfied({ codes, names, line: l })) continue;
      // Bộ quy tắc v2.1: tách 2 nhánh BNP — có suy tim, không suy thận: điều chỉnh về giá Pro-BNP (không từ chối); không có suy tim: rà chỉ định.
      if (rule.id === "BNP_NO_HEART_FAILURE_RENAL") {
        const hf = hasIcd(codes, ["I50", "I11.0", "I13.0", "I13.2"]);
        out.push(mk(l, `LAB_NEED_${rule.id}`, rule.risk, hf
          ? `BNP: ca có suy tim (${codes.join(", ")}) nhưng không có suy thận N17–N19 → thanh toán theo giá Pro-BNP, không từ chối toàn bộ; đối chiếu và điều chỉnh phần chênh giá. Cơ sở: ${rule.basis}.`
          : `BNP: ca không có chẩn đoán suy tim (ICD: ${codes.length ? codes.join(", ") : "(trống)"}) → đối chiếu chỉ định trong hồ sơ. Cơ sở: ${rule.basis}.`, null));
        continue;
      }
      out.push(mk(l, `LAB_NEED_${rule.id}`, rule.risk, `${rule.label}: ICD của ca ${codes.length ? codes.join(", ") : "(trống)"}; chỉ xét trong dữ liệu đã nhập — dịch vụ/thuốc đi kèm nằm ngoài file hoặc ngoài đợt nhập sẽ không thấy được, cần đối chiếu hồ sơ. Cơ sở: ${rule.basis}.`, null));
    }
    // Nuôi cấy sát ngày ra viện (≤ 1 ngày) — không nhằm mục đích điều trị.
    for (const { l, k } of keyed) {
      const dis = l.discharge_date?.slice(0, 10);
      if (!/nuoi cay/.test(k) || /lao|mycobacter/.test(k)) continue;
      if (!dis || !l.order_date) { R.noData("LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC", "Thiếu ngày ra viện hoặc ngày y lệnh"); continue; }
      R.ok("LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC");
      if (dayNum(dis) - dayNum(l.order_date) <= 1 && dayNum(dis) - dayNum(l.order_date) >= 0) out.push(mk(l, "LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC", "LOW", `Nuôi cấy ngày ${l.order_date}, sát ngày ra viện ${dis}: khó có mục đích điều trị. Cơ sở: chuyên đề xét nghiệm (nuôi cấy không nhằm mục đích điều trị).`, null));
    }


    // An toàn thuốc theo dữ liệu tham chiếu dùng chung.
    const drugLines = keyed.filter((x) => isDrugLine(x.k, x.l));
    for (const { l } of drugLines) {
      // Require explicit drug classification or a registration number; no DVKT matching by name.
      if (maNhomKind(l.group_code) !== "DRUG" && !l.registration_number) continue;
      const keys = [l.drug_facility_code, l.item_code].map(v => (v ?? "").trim().toLowerCase()).filter(Boolean);
      const mapped = keys.filter(k => ingredientIndex.has(k)).map(k => ingredientIndex.get(k));
      const distinct = new Set(mapped.filter((v): v is string => typeof v === "string"));
      const ingredient = mapped.includes(null) || distinct.size !== 1 ? null : [...distinct][0];
      const review = reviewP0Drug({ ...l, icd: codes.join(";") || null, age_years: lineAge(l) }, ingredient);
      if (review.status === "NO_REFERENCE") continue;
      // Dòng sẽ được gắn cảnh báo đối chiếu thì phải tính là đã đánh giá; nếu ghi "thiếu dữ liệu" mà vẫn gắn cảnh báo,
      // số đối tượng vi phạm vượt số đã đánh giá → bằng chứng mâu thuẫn và máy chủ loại cả phần nhập (cả lô thành "không đủ dữ liệu").
      const flag = review.reasons.length > 0 && (review.sourceRows.length > 0 || review.paymentRows.length > 0);
      if (review.status === "INSUFFICIENT" && !flag) R.noData("DRUG_P0_SOURCE_REVIEW", review.reasons.join(" "));
      else R.ok("DRUG_P0_SOURCE_REVIEW");
      // Missing identity alone is not a violation and must not become a claim-level finding.
      if (!flag) continue;
      const payment = review.paymentRows.map(r => `STT ${r.stt}: ${r.condition}`).join("; ");
      out.push(mk(l, "DRUG_P0_SOURCE_REVIEW", "LOW", `Nguồn nội bộ chưa xác minh — chỉ đối chiếu hồ sơ: ${review.reasons.join(" ")}${payment ? " " + payment : ""}`, null));
    }
    for (const { l, k } of drugLines) {
      for (const c of [...DRUG_CONTRA_ICD, ...DRUG_CONTRA_ICD_SUPPLEMENT, ...DRUG_CONTRA_ICD_TOPIC]) {
        if (!c.drugs.some((d) => hasDrug(k, d))) continue;
        if (!codes.length) R.noData("DRUG_SAFETY_ICD", "Ca không có ICD"); else R.ok("DRUG_SAFETY_ICD");
        const hit = codes.find((cd) => c.icd.some((p) => icdMatches(cd, p)));
        if (hit) out.push(mk(l, "DRUG_SAFETY_ICD", "HIGH", `Thuốc có chống chỉ định với bệnh ${hit}${c.why ? ` (${c.why})` : ""}. Cơ sở: ${c.src === "PL2" ? "Phụ lục 2 cảnh báo thuốc–ICD" : c.src === "KD" ? "Danh mục thuốc–bệnh chống chỉ định của khoa Dược (tham chiếu nội bộ; là chống chỉ định chuyên môn, không đồng nghĩa điều kiện từ chối thanh toán BHYT — cần đối chiếu hồ sơ)" : c.src === "CD" ? "Chuyên đề giám định BHXH đã xuất toán tại bệnh viện (bộ chuyên đề v4) — chống chỉ định theo hướng dẫn sử dụng, cần đối chiếu hồ sơ" : "Danh mục tương tác thuốc–bệnh"}.`, null));
      }
      const age = lineAge(l);
      // Colistin chống chỉ định cho trẻ < 02 tháng tuổi (HDSD; chuyên đề tth TH.SC.0048 — chưa đủ căn cứ pháp lý). Tính theo THÁNG từ ngày sinh; thiếu ngày sinh → không kết luận.
      if (/colistin/.test(k)) { const mo0 = ageMonthsAt(l.birth_date, l.order_date ?? l.admit_date); if (mo0 === null) R.noData("DRUG_AGE_COLISTIN_UNDER_2_MONTHS", "Thiếu ngày sinh hoặc ngày y lệnh để tính tháng tuổi"); else R.ok("DRUG_AGE_COLISTIN_UNDER_2_MONTHS"); }
      if (/colistin/.test(k)) { const mo = ageMonthsAt(l.birth_date, l.order_date ?? l.admit_date); if (mo !== null && mo < 2) out.push(mk(l, "DRUG_AGE_COLISTIN_UNDER_2_MONTHS", "MEDIUM", `Colistin cho trẻ ${mo} tháng tuổi (< 02 tháng): hướng dẫn sử dụng ghi chống chỉ định. Cơ sở: HDSD thuốc (chuyên đề tth TH.SC.0048, chưa đủ căn cứ pháp lý) — cần đối chiếu hồ sơ.`, null)); }
      { const ageRuleHit = MIN_AGE_ALL.some((a) => a.drugs.some((d) => hasDrug(k, d))); const maxHit = MAX_AGE.some((m) => m.test.test(k)); if (ageRuleHit) { if (age === null) R.noData("DRUG_SAFETY_AGE", "Không tính được tuổi (thiếu ngày sinh/tuổi)"); else R.ok("DRUG_SAFETY_AGE"); } for (const m of MAX_AGE) if (m.test.test(k)) { if (age === null) R.noData(m.code, "Không tính được tuổi"); else R.ok(m.code); } void maxHit; }
      if (age !== null) {
        for (const a of MIN_AGE_ALL) if (a.drugs.some((d) => hasDrug(k, d)) && age < a.minAge) out.push(mk(l, "DRUG_SAFETY_AGE", a.src === "PL2" ? "HIGH" : "MEDIUM", a.src === "PL2" ? `Người bệnh ${fmtAge(age)}, thuốc không dùng cho trẻ dưới ${a.minAge} tuổi. Cơ sở: Phụ lục 2 cảnh báo thuốc–ICD (tờ hướng dẫn sử dụng, Dược thư quốc gia).` : `Người bệnh ${fmtAge(age)}, tờ hướng dẫn sử dụng thuốc ghi chống chỉ định dưới ${a.minAge} tuổi. Cơ sở: HDSD (chuyên đề giám định, chưa đủ căn cứ pháp lý thanh toán) — cảnh báo chuyên môn, cần đối chiếu.`, null));
        for (const m of MAX_AGE) if (m.test.test(k) && age >= m.maxAge) out.push(mk(l, m.code, m.risk, m.msg(fmtAge(age)), null));
      }
    }
    checkInteractionGroup(g, ingredientIndex, R, out, false);

    // Thuốc: chỉ định / chống chỉ định theo ICD của ca.
    const hasSurgery = names.some((n) => NEED_DRUG_ICD_SKIP_SURGERY.test(n));
    const hasIcuBed = names.some((n) => /giuong/.test(n) && /(hoi suc|\bicu\b)/.test(n));
    // Albumin máu ≤ 2,5 g/dl (g/L → g/dl) ở bất kỳ kết quả nào của ca: nhánh albumin máu của VBHN 15 STT 463 đã thỏa → không báo thiếu chỉ định sốc/ARDS.
    const albuminLow = g.some((l) => { const kk = norm(l); if (!/^(dinh luong )?albumin/.test(kk) || l.result_value == null || !Number.isFinite(l.result_value)) return false; if (l.group_code && maNhomKind(l.group_code) !== "LAB") return false; const v = l.result_value > 10 ? l.result_value / 10 : l.result_value; return v <= 2.5; });
    // Chỉ áp cho dòng thuốc (không phải DVKT/xét nghiệm có tên chứa hoạt chất). Danh sách chống chỉ định (deny) và chỉ định (allow) kiểm ĐỘC LẬP:
    // rule có cả hai (vd diacerein: allow M16/M17, deny K70–K77) báo khi trúng deny HOẶC không trúng allow; thiếu ICD của ca thì không kết luận.
    // Tên trên HIS thường là biệt dược ("Lipvar 20mg"): ghép thêm hoạt chất theo danh mục thuốc của cơ sở (mã thuốc/mã HIS) để nhận đúng thuốc.
    const drugKx = drugLines.map(({ l, k }) => { const cat = catalogOf(l); return { l, k, cat, kx: cat ? `${k} ${normHeader(cat.active)}` : k, route: catalogRoute(cat?.route) ?? drugRouteOf(k) }; });
    for (const rule of DRUG_ICD) for (const { l, kx: k, route: lineRoute } of drugKx) {
      if (!rule.test.test(k)) continue;
      if (rule.route && lineRoute === null) { R.noData(`DRUG_${rule.deny ? "CONTRA" : "INDIC"}_${rule.id}`, "Không xác định được đường dùng từ tên thuốc"); continue; }
      if (rule.route && lineRoute !== rule.route) continue; // đường dùng không khớp hoặc không xác định → không kết luận (xem countDrugRouteUnknown)
      if (rule.skipIfSurgery && hasSurgery) continue;
      if (rule.skipIfIcu && hasIcuBed) { R.noData(`DRUG_${rule.deny ? "CONTRA" : "INDIC"}_${rule.id}`, "Ca có giường hồi sức: điều kiện dự phòng loét stress hồi sức tích cực cần đối chiếu hồ sơ"); continue; }
      if (rule.skipIfAlbuminLow && albuminLow) { R.ok(`DRUG_${rule.deny ? "CONTRA" : "INDIC"}_${rule.id}`); continue; }
      if (!codes.length) { R.noData(`DRUG_${rule.deny ? "CONTRA" : "INDIC"}_${rule.id}`, "Ca không có ICD"); continue; }
      R.ok(`DRUG_${rule.deny ? "CONTRA" : "INDIC"}_${rule.id}`);
      const code = `DRUG_${rule.deny ? "CONTRA" : "INDIC"}_${rule.id}`;
      const hit = rule.deny ? codes.find((c) => rule.deny!.some((p) => icdMatches(c, p) && !(rule.denyExceptWith?.[p] ?? []).some((q) => codes.some((cc) => icdMatches(cc, q))))) : undefined;
      if (hit) { out.push(mk(l, code, "HIGH", `${rule.label}: ca có ICD ${hit} thuộc nhóm chống chỉ định. Cơ sở: ${rule.basis} (cần đối chiếu hồ sơ). ${icdContraAdvice(rule.deny!)}`, null)); continue; }
      if (rule.underAge !== undefined) { const ag = lineAge(l); if (ag !== null && ag >= rule.underAge) out.push(mk(l, code, "MEDIUM", `${rule.label}: người bệnh ${fmtAge(ag)}, thuốc chỉ được nêu cho trẻ dưới ${rule.underAge} tuổi. Cơ sở: ${rule.basis} (cần đối chiếu hồ sơ). Chỉ sàng lọc; chưa xác định tiền.`, null)); }
      if (rule.allow && !codes.some((c) => rule.allow!.some((p) => icdMatches(c, p)))) {
        out.push(mk(l, code, rule.deny ? "HIGH" : "MEDIUM", `${rule.label}: ICD của ca ${codes.join(", ")} không thuộc nhóm chỉ định. Cơ sở: ${rule.basis} (cần đối chiếu hồ sơ). ${icdMismatchAdvice(rule.allow)}${rule.extra ? ` Lưu ý: ICD phù hợp CHƯA đủ để kết luận được thanh toán — còn phải đối chiếu ${rule.extra}.` : ""} Chỉ sàng lọc; chưa xác định tiền.`, null));
      }
    }
    // Thuốc có điều kiện thanh toán theo nhóm bệnh (Phụ lục I TT 20/2022 và danh mục thuốc YHCT) chưa có quy tắc viết riêng: ghép hoạt chất với ghi chú văn bản
    // (theo đường dùng), lấy nhóm ICD từ bảng "Thuốc có điều kiện thanh toán" của phòng. Chỉ cảnh báo, không tính tiền.
    for (const { l, kx, cat, route } of drugKx) {
      if (l.group_code && maNhomKind(l.group_code) !== "DRUG") continue;
      // Đã có quy tắc chỉ định viết riêng (DRUG_ICD có nhóm được thanh toán, hoặc quy tắc LAB_NEED) thì không báo lại; quy tắc chỉ có chống chỉ định không thay được điều kiện thanh toán.
      if (TT20_HAS_OWN_RULE(kx)) continue;
      const routeText = cat?.route ?? (route === "inj" ? "Tiêm" : route === "oral" ? "Uống" : null);
      const activeText = cat?.active ?? l.item_name ?? "";
      let hits = matchDrugPayConditions(activeText, routeText, "TT20").filter((h) => !h.route_note);
      if (!hits.length) hits = matchDrugPayConditions(activeText, routeText, "YDCT").filter((h) => !h.route_note);
      if (!hits.length) continue;
      const conds = hits.map((h) => ({ h, c: PAY_ICD[h.list]?.get(h.stt) }));
      if (!conds.some((x) => x.c)) continue;
      // Một nhánh cùng hoạt chất không giới hạn bệnh (hoặc chỉ áp cho tuyến khác) → không kết luận được bằng ICD.
      if (conds.some((x) => !x.c)) continue;
      if (new Set(conds.map((x) => x.h.stt)).size > 1 && !routeText) { R.noData(DRUG_TT20_ICD_CODE, "Không xác định được đường dùng để chọn ghi chú văn bản"); continue; }
      if (!codes.length) { R.noData(DRUG_TT20_ICD_CODE, "Ca không có ICD"); continue; }
      R.ok(DRUG_TT20_ICD_CODE);
      const allow = [...new Set(conds.flatMap((x) => x.c!.icd))];
      if (codes.some((c) => allow.some((p) => icdMatches(c, p)))) continue;
      const first = conds[0];
      out.push(mk(l, DRUG_TT20_ICD_CODE, "MEDIUM", `${first.h.name} (${PAY_LIST_NAME[first.h.list] ?? first.h.list} STT ${[...new Set(conds.map((x) => x.h.stt))].join(", ")}, ${first.h.route}): ${first.h.note.replace(/\s+/g, " ").trim()} ICD của ca ${codes.join(", ")} không thuộc nhóm bệnh được thanh toán (${first.c!.text}). Chỉ cảnh báo: nhóm ICD do phòng ánh xạ từ ghi chú văn bản, cần đối chiếu hồ sơ; không tính tiền. ${icdMismatchAdvice(allow)}`, null));
    }
  }

  // Procalcitonin theo người bệnh (liên hồ sơ).
  { const shockCase = new Map<string, boolean>(); for (const [ck, g] of byCase) shockCase.set(ck, g.some((l) => icdListOf(l).some((c) => icdMatches(c, "R57.2") || icdMatches(c, "R65.2")))); procalcitoninChecks(lines, R, out, (l) => shockCase.get(l.case_ref.toLowerCase()) === true); }

  // Khoảng cách giữa các lần theo mã người bệnh (khác ca) hoặc cùng ca khi across="case".
  for (const iv of INTERVALS) {
    // Các mốc theo phác đồ/ngoại lệ không phải khoảng cách tối thiểu phổ quát.
    // Giữ mã đã duyệt; không kết luận tài chính khi chưa có hồ sơ điều trị.
    const groups = new Map<string, ReviewLine[]>();
    const caseCodes = new Map<string, string[]>();
    for (const [ck, g] of byCase) caseCodes.set(ck, [...new Set(g.flatMap(icdListOf))]);
    for (const l of lines) {
      const k = norm(l); if (!k) continue;
      if (!iv.test(k, caseCodes.get(l.case_ref.toLowerCase()) ?? [])) continue;
      const day = l.order_date;
      if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) { R.noData(`LAB_INTERVAL_${iv.id}`, "Thiếu hoặc sai ngày y lệnh"); continue; }
      const patient = l.patient_code?.trim().toLowerCase();
      const gk = iv.across === "case" ? (patient || l.case_ref.trim().toLowerCase()) : patient;
      if (!gk) { R.noData(`LAB_INTERVAL_${iv.id}`, "Thiếu mã người bệnh để nối các lần khám"); continue; }
      R.ok(`LAB_INTERVAL_${iv.id}`);
      groups.set(gk, [...(groups.get(gk) ?? []), l]);
    }
    for (const group of groups.values()) {
      group.sort((a, b) => a.order_date!.localeCompare(b.order_date!));
      let last: ReviewLine | null = null;
      const sideOf = (l: ReviewLine) => (iv.side ? iv.side(norm(l)) : null);
      const lastBySide = new Map<string, ReviewLine>();
      for (const l of group) {
        if (iv.side) {
          // Chỉ so với lần trước CÙNG bên mắt; bên chưa xác định thì so với lần gần nhất bất kỳ (không loại trừ được → cần đối chiếu).
          const sd = sideOf(l);
          const cands = [...lastBySide.entries()].filter(([s2]) => sd === null || s2 === "?" || s2 === sd).map(([, v]) => v).sort((a, b) => b.order_date!.localeCompare(a.order_date!));
          const prev = cands[0] ?? null;
          if (prev) {
            const gap = dayNum(l.order_date!) - dayNum(prev.order_date!);
            const days = typeof iv.days === "function" ? iv.days([]) : iv.days;
            if (gap > 0 && gap < days) out.push(mk(l, `LAB_INTERVAL_${iv.id}`, "LOW", `Khoảng cách ngày y lệnh ${gap} ngày (< ${days} ngày) giữa hai lần tiêm; ${sd ? `bên mắt ${sd === "R" ? "phải" : "trái"} theo tên dịch vụ` : "KHÔNG xác định được bên mắt (XML không có trường riêng) nên chưa loại trừ được tiêm hai mắt khác nhau"}. Chỉ sàng lọc theo hướng dẫn sử dụng (không phải điều kiện thanh toán BHYT): CẦN ĐỐI CHIẾU bên mắt, hồ sơ và chỉ định; không kết luận, không tính tiền.`, null));
          }
          lastBySide.set(sd ?? "?", l);
          continue;
        }
        const sameCase = !!last && last.case_ref.toLowerCase() === l.case_ref.toLowerCase();
        if (last && (iv.across === "case" || !sameCase)) {
          const gap = dayNum(l.order_date!) - dayNum(last.order_date!);
          const days = typeof iv.days === "function" ? iv.days(caseCodes.get(l.case_ref.toLowerCase()) ?? []) : iv.days;
          if (gap > 0 && gap < days && gap >= (iv.minGap ?? 0)) {
            out.push(mk(l, `LAB_INTERVAL_${iv.id}`, "LOW", `Khoảng cách ngày y lệnh ${gap} ngày — chỉ sàng lọc theo mốc tham khảo ${days} ngày; cần đối chiếu ngày thực hiện, mục đích, phác đồ, điều kiện thanh toán và ngoại lệ (kể cả bên mắt với ranibizumab). Không kết luận vi phạm thanh toán. ${iv.basis}.`, null));
          }
        }
        last = l; // luôn lấy dòng gần nhất (cùng hồ sơ thì cập nhật sang dòng muộn hơn) để đợt sau so với NGÀY CUỐI của đợt trước
      }
    }
  }

  // Tài liệu chuyên môn Bộ Y tế 12/2026 (ĐTĐ típ 2 QĐ 4031, SXHD QĐ 3848): cảnh báo đối chiếu, không tính tiền.
  out.push(...runGuideline2026Checks(lines, R));

  // TT 24/2025 khoản 3a: tổng chi phí thiết bị y tế một lần dùng DVKT không quá 45 tháng lương cơ sở. File HIS không có liên kết VTYT→DVKT nên gộp theo ngày y lệnh của đợt (xấp xỉ).
  const vtytDay = new Map<string, { sum: number; first: ReviewLine; day: string }>();
  for (const l of lines) {
    if (!l.group_code || !isSupplyGroup(l.group_code)) continue; // VTYT xác định theo bảng MA_NHOM chung (chưa nạp → không kết luận)
    const day = (l.order_date ?? l.discharge_date ?? "").slice(0, 10); const a = amountOf(l);
    if (!day) { R.noData("VTYT_TOTAL_OVER_45_SALARY", "Thiếu ngày y lệnh/ra viện"); continue; }
    const ap45 = tt24Applicability(l);
    if (ap45.applies === null) { R.noData("VTYT_TOTAL_OVER_45_SALARY", ap45.reason); continue; }
    if (!ap45.applies) continue;
    if (a === null) { R.noData("VTYT_TOTAL_OVER_45_SALARY", "Thiếu thành tiền"); continue; }
    if (!basicSalaryOn(day)) { R.noRef("VTYT_TOTAL_OVER_45_SALARY", "Chưa có mốc lương cơ sở tại ngày áp dụng"); continue; }
    // Sufficient for daily screening only; finding explicitly requires per-procedure verification.
    R.ok("VTYT_TOTAL_OVER_45_SALARY");
    // VBHN 14 Điều 3 khoản 2 điểm b (Ví dụ 2): thiết bị có mức thanh toán tại cột 5 được tính theo MỨC ĐÓ (không phải giá mua); thiết bị có TỶ LỆ thanh toán cột 5 (Y-90, STT 330) không áp trần này;
    // stent phủ thuốc thứ 2 trở đi tính riêng (điểm c) nên chỉ tính 1 stent vào tổng.
    if (/\by[ -]?90\b/.test(norm(l))) continue;
    const kn = norm(l); const capDef = STENT_PAY_CAPS.find((c) => c.re.test(kn)); const ql = l.quantity !== null && l.quantity > 0 ? l.quantity : null;
    let contrib = a;
    if (capDef && ql) contrib = Math.min(a, capDef.cap * (capDef.stt === 144 ? 1 : ql));
    else if (/thuy tinh the nhan tao/.test(kn) && ql) contrib = Math.min(a, IOL_PAY_CAP * ql);
    const k = `${l.case_ref.toLowerCase()}|${day}`; const cur = vtytDay.get(k);
    vtytDay.set(k, { sum: (cur?.sum ?? 0) + contrib, first: cur?.first ?? l, day });
  }
  for (const { sum, first, day } of vtytDay.values()) {
    const sal = basicSalaryOn(day); if (!sal) continue;
    const cap = VTYT_CAP_MONTHS * sal;
    if (sum > cap + 1e-9) out.push(mk(first, "VTYT_TOTAL_OVER_45_SALARY", "LOW", `Tổng chi phí vật tư y tế ngày ${day} là ${Math.round(sum).toLocaleString("vi-VN")} đ, vượt 45 tháng lương cơ sở (${cap.toLocaleString("vi-VN")} đ với lương cơ sở ${sal.toLocaleString("vi-VN")} đ). Hệ thống gộp theo ngày, chưa tách từng dịch vụ kỹ thuật và chưa loại thiết bị có tỷ lệ thanh toán riêng (chỉ loại thiết bị có TỶ LỆ thanh toán cột 5 như Y-90; thiết bị có mức thanh toán cột 5 đã được tính theo mức) và chưa nhân theo mức hưởng của người bệnh — chỉ là cảnh báo cần đối chiếu, chưa quy ra số tiền.`, null));
  }

  // Liều tối đa theo hướng dẫn sử dụng (chuyên đề thuốc TH_TP1/3/19/25): chỉ kết luận khi đủ hàm lượng (một giá trị mg), số lượng và số ngày dùng.
  const DOSE_DAY: { test: RegExp; max: number }[] = [{ test: /amlodipin/, max: 10 }, { test: /meloxicam/, max: 15 }, { test: /saxagliptin/, max: 5 }];
  const DOSE_COMBO = /(\+|\/|valsartan|olmesartan|telmisartan|perindopril|losartan|atorvastatin|metformin|dapagliflozin|\bml\b)/;
  const strengthMg = (k: string): number | null => { const m = [...k.matchAll(/(\d+(?:[.,]\d+)?)\s*mg\b/g)]; return m.length === 1 ? Number(m[0][1].replace(",", ".")) : null; };
  const azithroByCase = new Map<string, { mg: number; first: ReviewLine }>();
  for (const l of lines) {
    const k = norm(l); if (!k || !isDrugLine(k, l)) continue;
    const doseSubject = /azithromycin/.test(k) || DOSE_DAY.some((d) => d.test.test(k));
    const mg = strengthMg(k) ?? strengthMg(normHeader(l.strength ?? "")); const q = l.quantity;
    if (doseSubject && !DOSE_COMBO.test(k) && (mg === null || q === null || q === undefined || q <= 0)) { R.noData("DRUG_DOSE_OVER_LABEL_MAX", "Thiếu hàm lượng (một giá trị mg) hoặc số lượng"); continue; }
    if (mg === null || q === null || q === undefined || q <= 0) continue;
    if (/azithromycin/.test(k) && !DOSE_COMBO.test(k) && !/nhỏ mắt|nho mat/.test(k)) { R.ok("DRUG_DOSE_OVER_LABEL_MAX"); const c = l.case_ref.toLowerCase(); const cur = azithroByCase.get(c); azithroByCase.set(c, { mg: (cur?.mg ?? 0) + mg * q, first: cur?.first ?? l }); continue; }
    const rule = DOSE_DAY.find((d) => d.test.test(k)); if (!rule || DOSE_COMBO.test(k)) continue;
    const days = l.drug_days; if (!days || days <= 0) { R.noData("DRUG_DOSE_OVER_LABEL_MAX", "Thiếu số ngày dùng thuốc"); continue; }
    R.ok("DRUG_DOSE_OVER_LABEL_MAX");
    const daily = (mg * q) / days;
    if (daily > rule.max + 1e-9) out.push(mk(l, "DRUG_DOSE_OVER_LABEL_MAX", "MEDIUM", `${l.item_name ?? k}: liều trung bình ${daily.toFixed(1)} mg/ngày (${q} đơn vị × ${mg} mg ÷ ${days} ngày) vượt liều tối đa ${rule.max} mg/ngày theo hướng dẫn sử dụng. Cơ sở: HDSD/Dược thư (chuyên đề thuốc, chưa đủ căn cứ pháp lý) — cần đối chiếu y lệnh thực tế, không quy ra tiền.`, null));
  }
  for (const { mg, first } of azithroByCase.values()) if (mg > 1500 + 1e-9) out.push(mk(first, "DRUG_DOSE_OVER_LABEL_MAX", "LOW", `Azithromycin tổng ${mg} mg trong ca, vượt 1.500 mg/đợt điều trị theo hướng dẫn sử dụng; ca có thể gồm nhiều đợt điều trị — cần đối chiếu, không quy ra tiền. Cơ sở: HDSD/Dược thư (chuyên đề TH_TP3).`, null));
  // Chuyên đề TH_TP02 (bộ chuyên đề v4): Amoxicillin + Acid clavulanic — liều một lần không quá 200 mg acid clavulanic.
  for (const l of lines) {
    const k = norm(l); if (!k || !isDrugLine(k, l) || !/clavulan/.test(k)) continue;
    const clav = clavulanicMgPerUnit(l); const per = unitsPerDose(l.dose_text);
    if (clav === null) { R.noData("DRUG_CLAVULANIC_OVER_200MG", "Không tách được hàm lượng acid clavulanic (tên thuốc/HAM_LUONG)"); continue; }
    if (per === null) { R.noData("DRUG_CLAVULANIC_OVER_200MG", "Thiếu hoặc không đọc được liều mỗi lần (LIEU_DUNG)"); continue; }
    R.ok("DRUG_CLAVULANIC_OVER_200MG");
    const dose = clav * per;
    if (dose > 200 + 1e-9) out.push(mk(l, "DRUG_CLAVULANIC_OVER_200MG", "MEDIUM", `${l.item_name ?? k}: ${per} đơn vị/lần × ${clav} mg acid clavulanic = ${dose} mg/lần, vượt 200 mg acid clavulanic một lần theo hướng dẫn sử dụng. Cơ sở: chuyên đề BHXH TH_TP02 (đã xuất toán tại bệnh viện), HDSD — không quy ra tiền.`, null));
  }
  // Chuyên đề TH_TP26 (bộ chuyên đề v4): thuốc giải phóng kéo dài/biến đổi không được bẻ viên — liều lẻ mỗi lần hoặc số lượng có phần lẻ.
  for (const l of lines) {
    const k = norm(l); if (!k || !isDrugLine(k, l)) continue;
    if (!SR_FORM.test(k) && !SR_FORM.test(normHeader(l.dosage_form ?? "")) && !SR_BRAND.test(k)) continue;
    const per = unitsPerDose(l.dose_text); const q = l.quantity;
    const fracQty = typeof q === "number" && Number.isFinite(q) && Math.abs(q - Math.round(q)) > 1e-9;
    const fracDose = per !== null && Math.abs(per - Math.round(per)) > 1e-9;
    if (per === null && !fracQty) { R.noData("DRUG_SR_XR_MR_SPLIT_DOSE", "Thiếu hoặc không đọc được liều mỗi lần (LIEU_DUNG)"); continue; }
    R.ok("DRUG_SR_XR_MR_SPLIT_DOSE");
    if (fracDose || fracQty) out.push(mk(l, "DRUG_SR_XR_MR_SPLIT_DOSE", "LOW", `${l.item_name ?? k}: thuốc giải phóng kéo dài nhưng kê ${fracDose ? `${per} viên/lần` : `số lượng lẻ ${q}`} (phải bẻ viên). Cơ sở: chuyên đề BHXH TH_TP26 (đã xuất toán tại bệnh viện), HDSD không nhai, bẻ, nghiền; trừ viên có vạch chia mà HDSD cho phép bẻ — cần đối chiếu, không quy ra tiền.`, null));
  }

  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}`; if (!uniq.has(k)) uniq.set(k, f); }
  return [...uniq.values()];
}

/** Số dòng thuốc thuộc nhóm có quy tắc theo tuổi (chống chỉ định trẻ nhỏ, diacerein ≥ 65 tuổi) nhưng không tính được tuổi (không có ngày sinh/tuổi, hoặc thiếu ngày y lệnh và ngày vào viện) nên quy tắc không đánh giá được. */
export function countAgeUnassessable(lines: ReviewLine[]): number {
  let n = 0;
  for (const l of lines) {
    const k = norm(l);
    if (!k || !isDrugLine(k, l)) continue;
    const ageRule = MIN_AGE_ALL.some((a) => a.drugs.some((d) => hasDrug(k, d))) || MAX_AGE.some((m) => m.test.test(k));
    if (ageRule && lineAge(l) === null) n++;
    else if (/colistin/.test(k) && !ageRule && ageMonthsAt(l.birth_date, l.order_date ?? l.admit_date) === null) n++; // Colistin cần ngày sinh để tính tháng tuổi
  }
  return n;
}

/** Dấu thời gian (ms) từ chuỗi có GIỜ (yyyymmddHHMM[SS] hoặc ISO có giờ); chỉ có ngày → null (không suy giờ). */
function hoursBetween(a: string | null | undefined, b: string | null | undefined): number | null {
  const x = hourStamp(a), y = hourStamp(b);
  return x !== null && y !== null && y >= x ? (y - x) / 3600000 : null;
}
function hourStamp(v: string | null | undefined): number | null {
  if (!v) return null; const t = String(v).trim();
  let m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(t);
  if (!m) m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(t);
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
}

/** Số dòng thuốc thuộc hoạt chất có quy tắc theo đường dùng nhưng KHÔNG xác định được đường dùng từ tên → quy tắc không đánh giá (INSUFFICIENT_DATA), không mặc định tiêm/uống. */
export function countDrugRouteUnknown(lines: ReviewLine[]): number {
  let n = 0;
  const routed = DRUG_ICD.filter((r) => r.route);
  for (const l of lines) {
    const k = norm(l); if (!k || !isDrugLine(k, l)) continue;
    if (routed.some((r) => r.test.test(k)) && drugRouteOf(k) === null) n++;
  }
  return n;
}

/** Tham số của quy tắc (ngưỡng, danh sách ICD, biểu thức nhận diện, căn cứ) dạng chuỗi ổn định — dùng để băm phiên bản quy tắc: đổi tham số thì phiên bản đổi dù mã quy tắc giữ nguyên. */
const ser = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === "function" ? x.toString() : x instanceof RegExp ? x.source : x));

/** Nguồn THỰC TẾ của từng quy tắc thuốc (lấy từ chính dữ liệu quy tắc, KHÔNG suy từ tiền tố mã): văn bản trích dẫn + vai trò của quy tắc. */
export type DrugRuleRole = "INDICATION" | "CONTRAINDICATION" | "PAYMENT" | "PAIR" | "INTERVAL" | "DOSE";
export type DrugRuleSource = { basis: string; role: DrugRuleRole };
export function drugRuleSource(code: string): DrugRuleSource | null {
  const iv = INTERVALS.find((r) => `LAB_INTERVAL_${r.id}` === code);
  if (iv) return /^(PALONOSETRON_7D|RANIBIZUMAB_28D)$/.test(iv.id) ? { basis: iv.basis, role: "INTERVAL" } : null;
  const di = DRUG_ICD.find((r) => `DRUG_${r.deny ? "CONTRA" : "INDIC"}_${r.id}` === code);
  if (di) return { basis: di.basis, role: di.deny ? "CONTRAINDICATION" : "INDICATION" };
  const ma = MAX_AGE.find((m) => m.code === code);
  if (ma) return { basis: ma.basis, role: ma.role };
  switch (code) {
    case "DRUG_PAY_RATIO_OVER_CAP": return { basis: [...new Set(PAY_RATIO_CAPS.map((c) => c.basis))].join(" | "), role: "PAYMENT" };
    case "DRUG_INDIC_TT20_ICD": return { basis: "TT 20/2022/TT-BYT Phụ lục I (ghi chú cột 8); TT 05/2015/TT-BYT danh mục thuốc YHCT (hợp nhất 2025, cột ghi chú); nhóm ICD theo bảng \"Thuốc có điều kiện thanh toán\" và \"Thuốc YDCT có ĐK thanh toán\" của phòng (Drive BHYT_EXCEL)", role: "INDICATION" };
    case "DRUG_SAFETY_PAIR": return { basis: "QĐ 5948/QĐ-BYT (danh mục tương tác thuốc chống chỉ định phối hợp — danh mục chuyên môn) và danh sách khoa Dược", role: "PAIR" };
    case "DRUG_SAFETY_ICD": return { basis: "Phụ lục 2 cảnh báo thuốc–ICD (sheet khoa Dược), HDSD", role: "CONTRAINDICATION" };
    case "DRUG_SAFETY_AGE": return { basis: "Phụ lục 2 cảnh báo thuốc–tuổi (sheet khoa Dược), HDSD", role: "CONTRAINDICATION" };
    case "DRUG_AGE_COLISTIN_UNDER_2_MONTHS": return { basis: "Hướng dẫn sử dụng thuốc (chống chỉ định trẻ < 02 tháng tuổi)", role: "CONTRAINDICATION" };
    case "DRUG_DOSE_OVER_LABEL_MAX": return { basis: "Hướng dẫn sử dụng thuốc, Dược thư QG (liều tối đa)", role: "DOSE" };
    case "DRUG_CLAVULANIC_OVER_200MG": return { basis: "Chuyên đề BHXH TH_TP02 (bộ chuyên đề v4), hướng dẫn sử dụng thuốc (acid clavulanic ≤ 200 mg/lần)", role: "DOSE" };
    case "DRUG_SR_XR_MR_SPLIT_DOSE": return { basis: "Chuyên đề BHXH TH_TP26 (bộ chuyên đề v4), hướng dẫn sử dụng thuốc (không nhai, bẻ, nghiền viên giải phóng kéo dài)", role: "DOSE" };
    case "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS": return { basis: "Hướng dẫn sử dụng thuốc (tối đa 11 ngày)", role: "DOSE" };
    default: return null;
  }
}
export function labDrugRuleParams(code: string): string {
  const iv = INTERVALS.find((r) => `LAB_INTERVAL_${r.id}` === code); if (iv) return ser(iv);
  const nr = NEED_RULES.find((r) => `LAB_NEED_${r.id}` === code); if (nr) return ser({ ...nr, icd: ICD_NEED.has(nr.id) });
  const di = DRUG_ICD.find((r) => `DRUG_${r.deny ? "CONTRA" : "INDIC"}_${r.id}` === code); if (di) { const ma = MAX_AGE.find((m) => m.code === code); return ser(ma ? { ...di, maxAge: ma.maxAge } : di); }
  const pr = LAB_DRUG_PAIRS.find((r) => `LAB_PAIR_${r.id}` === code); if (pr) return ser(pr);
  if (code === "DRUG_PAY_RATIO_OVER_CAP") return ser(PAY_RATIO_CAPS);
  if (code === "DRUG_INDIC_TT20_ICD") return ser({ TT20: DRUG_TT20_ICD_INCLUDE, YDCT: DRUG_YDCT_ICD_INCLUDE });
  if (code.startsWith("DRUG_AGE_MAX_")) return ser(MAX_AGE.filter((m) => m.code === code));
  if (code === "DRUG_DOSE_OVER_LABEL_MAX") return ser({ day: [10, 15, 5], azithro: 1500 });
  if (code === "DRUG_CLAVULANIC_OVER_200MG") return ser({ clavulanicMaxPerDoseMg: 200 });
  if (code === "DRUG_SR_XR_MR_SPLIT_DOSE") return ser({ form: SR_FORM.source, brand: SR_BRAND.source });
  if (code === "VTYT_TOTAL_OVER_45_SALARY") return ser({ months: VTYT_CAP_MONTHS, from: TT24_EFFECTIVE, salary: BASIC_SALARY_BY_DATE });
  if (code === "VTYT_IOL_OVER_PRICE_CAP") return ser({ cap: IOL_PAY_CAP, from: TT24_EFFECTIVE });
  if (code === "VTYT_PL01_OVER_PAY_CAP") return ser({ caps: STENT_PAY_CAPS.map((c) => [c.stt, c.cap]) });
  if (code === "VTYT_STENT_MULTI_PAYMENT") return ser({ nth: STENT_NTH, from: TT24_EFFECTIVE });
  return "";
}
