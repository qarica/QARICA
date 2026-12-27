/**
 * Căn cứ chuyên môn (phác đồ, hướng dẫn chẩn đoán điều trị của Bộ Y tế) gắn với dịch vụ kỹ thuật theo TÊN dịch vụ — hiện ở menu Danh mục kỹ thuật,
 * phần "Tra căn cứ Bộ Y tế theo dịch vụ kỹ thuật", cạnh căn cứ QTKT. Đây là dữ liệu văn bản Bộ Y tế dùng chung cả nước (không theo bệnh viện).
 * Khác căn cứ QTKT: phác đồ cho biết chỉ định, tần suất theo bệnh; không phải điều kiện thanh toán BHYT.
 * Nguồn đọc bản PDF gốc ngày 27/12/2026; trang ghi theo số in trên tài liệu. `rule` = mã quy tắc rà soát BHYT dùng căn cứ này (nếu có).
 */
export type GuidelineRef = { id: string; test: RegExp; not?: RegExp; doc: string; clause: string; scope: string; text: string; rule?: string };

export const GUIDELINE_DOCS = {
  QD4031: "QĐ 4031/QĐ-BYT ngày 25/12/2026 – Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2",
  QD3848: "QĐ 3848/QĐ-BYT ngày 08/12/2026 – Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue",
  QD4035: "QĐ 4035/QĐ-BYT ngày 25/12/2026 – Hướng dẫn chẩn đoán và điều trị bệnh theo YHCT, kết hợp YHCT với YHHĐ, tập IV",
} as const;

const DM = "Người bệnh ĐTĐ típ 2";
const T18 = "Bảng 2.1, trang 18";
const T19 = "Bảng 2.1, trang 19";
/**
 * Bảng 2.1 chỉ nói về xét nghiệm, thăm dò ở người bệnh ĐTĐ (máu, nước tiểu, ECG, siêu âm, đáy mắt…), nên loại các kỹ thuật chỉ trùng chữ:
 * phẫu thuật, gây mê/tê, hồi sức, thủ thuật điều trị, nghiệm pháp, y học hạt nhân, mẫu dịch (dịch não tủy, dịch chọc dò, thủy dịch; "miễn dịch" vẫn giữ).
 * Đã dò trên toàn bộ tên kỹ thuật TT23 và danh mục bệnh viện ngày 27/12/2026 (vd "gót", "gọt" bỏ dấu thành "got" trùng AST/GOT).
 */
const DM_NOT = /^(gay me|gay te|hoi suc|gmhs)\b|phau thuat|\bpt\b|thay huyet tuong|dieu chinh|dieu tri|\blay calci|\bcay (may|thiet bi)|nghiem phap|\bpet\b|spect|xa hinh|(?<!mien )\bdich\b/;
const dm = (id: string, test: RegExp, text: string, clause = T18, rule?: string, not?: RegExp): GuidelineRef =>
  ({ id, test, not: not ? new RegExp(`${DM_NOT.source}|${not.source}`) : DM_NOT, doc: GUIDELINE_DOCS.QD4031, clause, scope: DM, text, rule });

export const GUIDELINE_REFS: GuidelineRef[] = [
  // QĐ 4031 Bảng 2.1 (trang 18–19): xét nghiệm, thăm dò ở người bệnh ĐTĐ típ 2.
  dm("DM_CBC", /tong phan tich te bao mau|cong thuc mau/, "Lần đầu; 3–6 tháng, tùy tình trạng người bệnh", T18, "LAB_INTERVAL_CBC_180D_CHRONIC"),
  dm("DM_GLUCOSE", /^dinh luong glucose\b/, "Lần đầu; mỗi lần khám", T18, undefined, /mao mach|tai giuong|lien tuc|nghiem phap|dung nap|dich|nieu/),
  dm("DM_HBA1C", /hba1c/, "Lần đầu; mỗi 90 ngày hoặc khi nhập viện không có thông số tham khảo của những lần khám trước", T18, "LAB_INTERVAL_HBA1C_90D"),
  dm("DM_FRUCTOSAMINE", /fructosamin/, "Lần đầu; mỗi lần khám, trừ lần khám có làm HbA1c", T18, "DM_FRUCTOSAMINE_WITH_HBA1C"),
  dm("DM_INSULIN_CPEPTIDE", /^(dinh luong )?(c ?peptid|insulin)\b/, "Lần đầu; làm C-peptide hoặc insulin", T18, "DM_INSULIN_WITH_C_PEPTIDE"),
  dm("DM_UREA", /^dinh luong ure\b/, "Lần đầu; xét nghiệm mỗi lần khám", T18, undefined, /nieu/),
  dm("DM_CREATININE", /^dinh luong creatinin\b/, "Lần đầu; xét nghiệm mỗi lần khám", T18, undefined, /nieu|kinase/),
  dm("DM_ALT_AST", /^do hoat do (alt|ast|got|gpt)\b/, "Lần đầu; xét nghiệm mỗi lần khám"),
  dm("DM_ELECTROLYTE", /^dien giai do|^dinh luong (natri|kali|calci|canxi|clo)\b/, "Tùy tình trạng người bệnh", T18, undefined, /nieu|clo test|test nhanh/),
  dm("DM_GGT", /\bggt\b|gamma ?gt|glutamyl/, "Tùy tình trạng người bệnh"),
  dm("DM_ALBUMIN_PROTEIN", /^dinh luong (albumin|protein toan phan)\b/, "Tùy tình trạng người bệnh", T18, undefined, /nieu|microalbumin|c reactive|crp|dien di|globulin/),
  dm("DM_URIC", /acid uric/, "Lần đầu; tùy tình trạng người bệnh: suy thận, gút mạn, viêm khớp…", T18, "LAB_INTERVAL_URIC_ACID_90D"),
  dm("DM_ABI_CK", /\babi\b|co chan canh tay|^do hoat do ck (?!mb)/, "Lần đầu; tùy tình trạng người bệnh"),
  dm("DM_BNP", /bnp/, "12 tháng/lần, tùy tình trạng người bệnh (sàng lọc suy tim: mục 6.3.1 trang 43)", T18, "LAB_INTERVAL_DM_BNP_365D"),
  dm("DM_LIPID", /^dinh luong (cholesterol|triglycerid|hdl|ldl)|^dien di ldl|^vldl/, "Lần đầu; lipid máu (cholesterol toàn phần, triglyceride, HDL-C, LDL-C, non-HDL-C) 1–3 tháng/lần, tùy tình trạng người bệnh", T18, "LAB_INTERVAL_LIPID_PANEL_60D"),
  dm("DM_URINALYSIS", /tong phan tich nuoc tieu/, "Lần đầu; mỗi lần khám"),
  dm("DM_UACR", /albumin.*nieu|micro ?albumin|protein.*nieu|creatinin.*nieu|\buacr\b/, "Lần đầu; albumin niệu và creatinin niệu, tính uACR (không có thì protein niệu, PR/CR): làm lại mỗi năm hoặc theo yêu cầu lâm sàng", T18, "LAB_INTERVAL_DM_UACR_365D", /bence/),
  dm("DM_ECG", /dien tim|dien tam do/, "Lần đầu; 3–6 tháng/lần hoặc khi cần", T18, "CDHA_INTERVAL_ECG_90D_CHRONIC", /gang suc|holter|lap trinh|cap cuu|tai giuong|lien tuc|theo doi|thuc quan|bien co|tu xa/),
  dm("DM_CHEST_XRAY", /x ?quang (tim phoi|nguc)/, "Lần đầu; 1 năm/lần hoặc khi cần", T18, "CDHA_INTERVAL_DM_CHEST_XRAY_365D"),
  dm("DM_US_ABDOMEN", /sieu am o bung/, "Lần đầu; 6 tháng/lần hoặc khi cần", T19, "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D", /cap cuu|tai giuong/),
  dm("DM_ECHO_DOPPLER", /^sieu am (doppler )?tim\b|doppler dong mach canh|doppler dong mach, tinh mach chi duoi|dong mach tinh mach chi duoi|^sieu am doppler mach mau$/, "Lần đầu; 1 năm/1 lần, tùy tình trạng người bệnh, làm khi cần", T19, "CDHA_INTERVAL_DM_ECHO_DOPPLER_365D", /thai|thuc quan|gang suc|cap cuu|tai giuong|can am|\b4d\b|dong van/),
  dm("DM_DENTAL", /kham rang ham mat|kham rhm/, "Lần đầu; 1 năm/lần, tùy tình trạng người bệnh", T19, "LAB_INTERVAL_DM_DENTAL_EXAM_365D"),
  dm("DM_FUNDUS", /^(soi|chup|kham) day mat|chup cat lop vong mac/, "Lần đầu; khám đáy mắt (có hoặc không kèm chụp đáy mắt) 1–2 năm/lần; các khám nghiệm chẩn đoán hình ảnh Nhãn khoa theo chỉ định bác sĩ chuyên khoa", T19, "CDHA_INTERVAL_DM_FUNDUS_365D", /cap cuu|retcam|so sinh/),
  dm("DM_CGM", /glucose (mau )?lien tuc|\bcgm\b/, "Ưu tiên cho người bệnh dùng insulin, người cao tuổi, có bệnh cấp tính kèm theo…", T19),
  dm("DM_CAPILLARY", /(glucose|duong (mau|huyet)).*(mao mach|tai giuong)|(mao mach|tai giuong).*(glucose|duong (mau|huyet))/, "Nội trú khoa thường: không dùng thuốc 1–2 lần/ngày; thuốc uống 2 lần/ngày; 2 mũi insulin hỗn hợp 3 lần/ngày; 3–4 mũi insulin 4 lần/ngày; đo thêm khi có triệu chứng hạ glucose máu; nặng, nhiễm trùng nặng, corticoid, phẫu thuật: ít nhất 4 lần/ngày. Ngoại trú dùng thuốc không phải insulin hay sulfonylurea: 2–3 lần mỗi tuần", "Phần 11, Bảng 11.1 và mục 2, trang 82–83", "DM_CAPILLARY_GLUCOSE_OVER_DAILY", /khong bao gom/),
  // QĐ 3848 (Sốt xuất huyết Dengue).
  { id: "DENGUE_NS1", test: /ns1/, doc: GUIDELINE_DOCS.QD3848, clause: "Mục 2.1.2.2, trang 14", scope: "Sốt xuất huyết Dengue", text: "Kháng nguyên NS1 từ ngày 1 đến ngày 7 của bệnh (ưu tiên 5 ngày đầu), ELISA hoặc test nhanh; không làm đồng thời với IgM/IgG", rule: "LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG, DENGUE_NS1_LATE" },
  { id: "DENGUE_IGM_IGG", test: /dengue.*(igm|igg)|(igm|igg).*dengue/, doc: GUIDELINE_DOCS.QD3848, clause: "Mục 2.1.2.2, trang 14", scope: "Sốt xuất huyết Dengue", text: "Kháng thể IgM, IgG (ELISA hoặc test nhanh) từ ngày thứ 5 của bệnh nếu NS1 âm tính", rule: "LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG" },
  { id: "DENGUE_PCR", test: /dengue.*(pcr|phan lap)|(pcr|phan lap).*dengue/, doc: GUIDELINE_DOCS.QD3848, clause: "Mục 2.1.2.2, trang 14", scope: "Sốt xuất huyết Dengue", text: "RT-PCR, phân lập vi rút: lấy máu trong giai đoạn sốt, ở cơ sở xét nghiệm có điều kiện" },
  { id: "DENGUE_CBC", test: /tong phan tich te bao mau|cong thuc mau|hematocrit/, doc: GUIDELINE_DOCS.QD3848, clause: "Mục 2.1.2.1 trang 13; mục 3.1.3 và 3.2.1.3 trang 17", scope: "Sốt xuất huyết Dengue", text: "Xét nghiệm thường quy; điều trị ngoại trú tái khám và làm xét nghiệm hằng ngày; có dấu hiệu cảnh báo theo dõi Hct mỗi 4–6 giờ" },
  // QĐ 4035 YHCT tập IV.
  { id: "TRIGGER_FINGER_INJECTION", test: /tiem.*(bao gan|gan gap|ngon tay lo xo|ngon lo xo)/, doc: GUIDELINE_DOCS.QD4035, clause: "Bài 2 Viêm gân gấp ngón tay, mục IV.2.1, trang 23", scope: "Ngón tay lò xo (M65.3)", text: "Tiêm corticoid tại chỗ: mỗi đợt cách nhau 3–6 tháng, mỗi năm không quá ba đợt; chống chỉ định khi nhiễm khuẩn, nấm tại hoặc gần vị trí tiêm; thận trọng khi đang dùng thuốc chống đông, rối loạn đông máu", rule: "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D, TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR, TRIGGER_FINGER_STEROID_CONTRA" },
];

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
/** Căn cứ phác đồ khớp với tên dịch vụ kỹ thuật. */
export function guidelineRefsFor(name: string): GuidelineRef[] {
  const k = fold(name);
  if (!k) return [];
  return GUIDELINE_REFS.filter((r) => r.test.test(k) && !(r.not && r.not.test(k)));
}
