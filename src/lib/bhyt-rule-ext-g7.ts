import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G7: quy tắc theo tài liệu chuyên môn Bộ Y tế ban hành tháng 12/2026 (đọc bản PDF gốc ngày 27/12/2026, trang ghi theo số in trên tài liệu).
 * Tài liệu chuyên môn là hướng dẫn chẩn đoán, điều trị, KHÔNG phải điều kiện thanh toán BHYT: mọi quy tắc nhóm này chỉ cảnh báo đối chiếu, không tính tiền.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json).
 */
const D = "2026-12-27";
const QD4031 = "QĐ 4031/QĐ-BYT ngày 25/12/2026 — tài liệu chuyên môn \"Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2\" (thay QĐ 5481/QĐ-BYT ngày 30/12/2020)";
const QD3848 = "QĐ 3848/QĐ-BYT ngày 08/12/2026 — \"Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue\"";
const QD4035 = "QĐ 4035/QĐ-BYT ngày 25/12/2026 — tài liệu chuyên môn \"Hướng dẫn chẩn đoán và điều trị bệnh theo y học cổ truyền, kết hợp y học cổ truyền với y học hiện đại\", tập IV";
const NOTE = "Tài liệu chuyên môn, không phải điều kiện thanh toán BHYT; quy tắc chỉ cảnh báo đối chiếu hồ sơ, không tính tiền.";
const g = (source: string, clause: string, effective_from: string, note: string): LegalBasis[] => [{ kind: "GUIDANCE", verification: "ORIGINAL_READ", source, clause, effective_from, note: `${note} ${NOTE}` }];

export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  LAB_INTERVAL_DM_BNP_365D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 18); mục 6.3.1 sàng lọc suy tim (trang 43)", "2026-12-25", "BNP, Pro-BNP máu: 12 tháng/lần, tùy tình trạng người bệnh."),
  LAB_INTERVAL_DM_UACR_365D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 18)", "2026-12-25", "Albumin niệu và creatinin niệu, tính uACR (không có thì protein niệu và creatinin niệu, tính PR/CR): xét nghiệm lần khám đầu, làm lại mỗi năm hoặc theo yêu cầu lâm sàng."),
  CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 19)", "2026-12-25", "Siêu âm ổ bụng: 6 tháng/lần hoặc khi cần."),
  CDHA_INTERVAL_DM_CHEST_XRAY_365D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 18)", "2026-12-25", "X-quang ngực: 1 năm/lần hoặc khi cần."),
  CDHA_INTERVAL_DM_ECHO_DOPPLER_365D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 19)", "2026-12-25", "Siêu âm tim, Doppler mạch: 1 năm/1 lần, tùy tình trạng người bệnh, làm khi cần."),
  CDHA_INTERVAL_DM_FUNDUS_365D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 19)", "2026-12-25", "Khám đáy mắt (có hoặc không kèm chụp đáy mắt): 1–2 năm/lần, tùy tình trạng người bệnh; các khám nghiệm chẩn đoán hình ảnh Nhãn khoa theo chỉ định bác sĩ chuyên khoa."),
  DM_FRUCTOSAMINE_WITH_HBA1C: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 18)", "2026-12-25", "Fructosamin máu: mỗi lần khám, trừ lần khám có làm HbA1c."),
  DM_INSULIN_WITH_C_PEPTIDE: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 18)", "2026-12-25", "Insulin/C-peptide máu: làm C-peptide hoặc insulin."),
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: g(QD4031, "Phần 11 mục 1 Bảng 11.1 (trang 82); mục 2 người bệnh ngoại trú (trang 82–83)", "2026-12-25", "Người bệnh nội trú khoa thường: ĐTĐ típ 2 không dùng thuốc 1–2 lần/ngày; dùng thuốc uống 2 lần/ngày; tiêm 2 mũi insulin hỗn hợp 3 lần/ngày; tiêm 3–4 mũi insulin 4 lần/ngày; đo thêm khi có triệu chứng hạ glucose máu; tiến triển nặng, nhiễm trùng nặng, dùng corticoid, phẫu thuật: ít nhất 4 lần/ngày. Ngoại trú: ĐTĐ típ 2 điều trị bằng thuốc không phải insulin hay sulfonylurea chỉ cần đo 2–3 lần mỗi tuần."),
  DM_ACEI_WITH_ARB: g(QD4031, "Mục điều trị tăng huyết áp ở người bệnh ĐTĐ (trang 40)", "2026-12-25", "Không phối hợp ức chế men chuyển với ức chế thụ thể."),
  DENGUE_NSAID: g(QD3848, "Mục 3.1.2 (trang 16); mục 5.7.2 (trang 46)", "2026-12-08", "Thuốc hạ nhiệt chỉ được dùng paracetamol đơn chất; không dùng NSAID như aspirin, ibuprofen, diclofenac… vì có thể gây xuất huyết, toan máu. Aspirin, clopidogrel đang dùng ở người bệnh tim mạch: tăng nguy cơ xuất huyết."),
  DENGUE_CORTICOID_UNCOMPLICATED: g(QD3848, "Mục 3.1.2 (trang 16)", "2026-12-08", "Không sử dụng corticoid trong điều trị SXHD không có biến chứng."),
  DENGUE_ADMISSION_NO_CRITERIA: g(QD3848, "Mục 3.1 chỉ định nhập viện (trang 15–16); mục 3.2.1 (trang 17)", "2026-12-08", "Phần lớn điều trị ngoại trú; nhập viện khi sống một mình, nhà xa, gia đình không theo dõi được, trẻ nhũ nhi, thừa cân béo phì, phụ nữ có thai, người ≥ 60 tuổi, bệnh mạn tính kèm theo, không uống đủ dịch; SXHD có dấu hiệu cảnh báo thì nhập viện."),
  LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D: g(QD4035, "Bài 2 Viêm gân gấp ngón tay (ngón tay lò xo), mục IV.2.1 (trang 23)", "2026-12-25", "Tiêm corticoid tại chỗ (methylprednisolon acetat, betamethason): mỗi đợt cách nhau 3–6 tháng, mỗi năm không quá ba đợt."),
  DM_STATIN_WITH_FIBRATE: g(QD4031, "Mục điều trị rối loạn lipid máu (trang 43)", "2026-12-25", "Không khuyến cáo phối hợp statin với fibrate, niacin hoặc thực phẩm bổ sung omega-3 vì không làm giảm thêm nguy cơ tim mạch; triglycerid > 200 mg/dL (> 2,3 mmol/L) và HDL-C < 40 mg/dL (< 1,0 mmol/L) thì fenofibrate phối hợp statin cải thiện kết cục tim mạch."),
  DM_REFILL_BEFORE_SUPPLY_END: [...g(QD4031, "Mục 2.3 Bảng 2 tái khám (trang 19)", "2026-12-25", "Tái khám 1–3 tháng; cấp thuốc trong 1–3 tháng."), { kind: "LAW", verification: "PARTIAL", source: "Thông tư 26/2025/TT-BYT quy định kê đơn thuốc hóa dược, sinh phẩm trong điều trị ngoại trú", clause: "Điều 6 khoản 8 (tối đa 30 ngày; bệnh thuộc Phụ lục VII tối đa 90 ngày) và khoản 9 (sửa, điều chỉnh thuốc thì kê đơn mới thay thế đơn cũ)", effective_from: "2025-07-01", note: "Đọc qua bản đăng trên luatvietnam.vn ngày 27/12/2026, chưa đọc bản ký số. Thông tư không có điều khoản riêng về cấp lại thuốc khi đơn cũ chưa dùng hết; quy tắc chỉ cảnh báo đối chiếu, không tính tiền." }],
  DENGUE_NS1_LATE: g(QD3848, "Mục 2.1.2.2 xét nghiệm chẩn đoán (trang 14)", "2026-12-08", "Xét nghiệm tìm kháng nguyên NS1 từ ngày 1 đến ngày 7 của bệnh (ưu tiên trong 5 ngày đầu); ELISA hoặc xét nghiệm nhanh tìm kháng thể IgM, IgG từ ngày thứ 5 của bệnh nếu NS1 âm tính."),
  DENGUE_PARACETAMOL_OVER_4G: g(QD3848, "Mục 3.1.2 (trang 16)", "2026-12-08", "Thuốc hạ nhiệt chỉ được dùng paracetamol đơn chất, 10–15 mg/kg/lần; tổng liều không quá 60 mg/kg/24 giờ, người lớn không quá 4 g/ngày."),
  LAB_INTERVAL_DM_DENTAL_EXAM_365D: g(QD4031, "Mục 2.3 Bảng 2.1 (trang 19)", "2026-12-25", "Khám RHM: 1 năm/lần, tùy tình trạng người bệnh."),
  DM_GESTATIONAL_ADMISSION_NO_CRITERIA: g(QD4031, "Phần ĐTĐ thai kỳ, mục 6.1 tiêu chí nhập viện (trang 80)", "2026-12-25", "Nhập viện khi glucose máu rất cao cần bắt đầu tiêm insulin ngay (glucose đói > 6,9 mmol/L hoặc sau ăn > 11 mmol/L; HbA1c ≥ 6,5%; nguy cơ hoặc đang toan ceton); không kiểm soát được glucose bằng chế độ ăn, luyện tập hoặc đã tiêm insulin vẫn không kiểm soát được; glucose dao động nhiều; dấu hiệu bất thường về thai (thai to, dư/đa ối, thiểu ối, giảm cử động thai, suy nhau thai, chậm phát triển trong tử cung, nguy cơ sinh non)."),
  DENGUE_IV_FLUID_NO_WARNING: g(QD3848, "Mục 3.1.1 bù dịch (trang 16); mục 3.2.1.4 (trang 17–18); mục 3.2.2.2 (trang 19)", "2026-12-08", "SXHD không dấu hiệu cảnh báo: bù dịch sớm bằng đường uống (Oresol, nước điện giải, nước trái cây). Chỉ định truyền dịch khi có ít nhất một dấu hiệu: SXHD có dấu hiệu cảnh báo, không uống được nước, có dấu hiệu mất nước, uống không đủ kèm Hct tăng cao; người lớn xem xét truyền dịch khi nôn nhiều, không uống được hoặc uống không đủ."),
  TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR: g(QD4035, "Bài 2 Viêm gân gấp ngón tay (ngón tay lò xo), mục IV.2.1 (trang 23)", "2026-12-25", "Tiêm corticoid tại chỗ (methylprednisolon acetat, betamethason): mỗi đợt cách nhau 3–6 tháng, mỗi năm không quá ba đợt."),
  TRIGGER_FINGER_STEROID_CONTRA: g(QD4035, "Bài 2 Viêm gân gấp ngón tay (ngón tay lò xo), mục IV.2.1 (trang 23)", "2026-12-25", "Chống chỉ định tuyệt đối tiêm corticoid tại chỗ: tổn thương do nhiễm khuẩn, nấm hoặc chưa loại trừ được nhiễm khuẩn; tổn thương nhiễm trùng trên hoặc gần vị trí tiêm. Chống chỉ định tương đối: cao huyết áp, ĐTĐ, viêm loét dạ dày tá tràng, đang dùng thuốc chống đông hoặc có rối loạn đông máu."),
};

export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {
  LAB_INTERVAL_DM_BNP_365D: { status: "PARTIAL", checked_at: D, gaps: "\"Tùy tình trạng người bệnh\" không kiểm được; chỉ loại ca có mã suy tim; so ngày y lệnh giữa hai hồ sơ." },
  LAB_INTERVAL_DM_UACR_365D: { status: "PARTIAL", checked_at: D, gaps: "\"Theo yêu cầu lâm sàng\" không kiểm được; chỉ loại ca có mã bệnh thận/thai; protein niệu 24 giờ không xét." },
  CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D: { status: "PARTIAL", checked_at: D, gaps: "\"Khi cần\" không kiểm được; chỉ báo khoảng 90–179 ngày (dưới 90 ngày do quy tắc siêu âm ổ bụng 90 ngày bắt); loại ca có bệnh bụng, thận, ung thư, thai theo ICD." },
  CDHA_INTERVAL_DM_CHEST_XRAY_365D: { status: "PARTIAL", checked_at: D, gaps: "\"Khi cần\" không kiểm được; loại ca có bệnh hô hấp, tim mạch, ung thư, chấn thương theo ICD." },
  CDHA_INTERVAL_DM_ECHO_DOPPLER_365D: { status: "PARTIAL", checked_at: D, gaps: "\"Làm khi cần\" không kiểm được; loại ca có bệnh tim mạch (trừ THA I10), loét bàn chân, phù theo ICD." },
  CDHA_INTERVAL_DM_FUNDUS_365D: { status: "PARTIAL", checked_at: D, gaps: "Văn bản ghi 1–2 năm, lấy mốc dưới 1 năm; chỉ định bác sĩ chuyên khoa Mắt không xác định được ngoài mã bệnh mắt (H, E11.3)." },
  DM_FRUCTOSAMINE_WITH_HBA1C: { status: "PARTIAL", checked_at: D, gaps: "\"Lần khám\" xấp xỉ bằng cùng ngày thực hiện trong cùng hồ sơ; không xét ca có thai hoặc thiếu máu (HbA1c có thể không tin cậy)." },
  DM_INSULIN_WITH_C_PEPTIDE: { status: "PARTIAL", checked_at: D, gaps: "Xét nghiệm insulin nhận theo tên (định lượng/xét nghiệm insulin, không phải thuốc); không xét ca hạ glucose máu E16, ĐTĐ típ 1, u tụy nội tiết." },
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: { status: "PARTIAL", checked_at: D, gaps: "Số mũi insulin/ngày không có trong dữ liệu: mốc 3 lần/ngày chỉ áp khi mọi insulin của ca là loại trộn sẵn (nhận theo tên), còn lại 4 lần/ngày; triệu chứng hạ glucose máu chỉ biết qua mã E16; hồi sức nhận theo tên khoa/giường; không xét ca có corticoid toàn thân, phẫu thuật, nhiễm trùng nặng, hôn mê/toan ceton." },
  DM_ACEI_WITH_ARB: { status: "PARTIAL", checked_at: D, gaps: "Cùng ngày y lệnh có thể là đổi thuốc trong ngày; nhận diện hoạt chất theo tên." },
  DENGUE_NSAID: { status: "PARTIAL", checked_at: D, gaps: "Thuốc NSAID trong cùng hồ sơ có mã A97, không so thời điểm chẩn đoán với ngày dùng thuốc; aspirin ở ca bệnh tim mạch mạn hạ mức cảnh báo." },
  DENGUE_CORTICOID_UNCOMPLICATED: { status: "PARTIAL", checked_at: D, gaps: "Chỉ xét ca chỉ có A97.0 (không có A97.1, A97.2); biến chứng/chỉ định khác của corticoid nhận theo danh sách ICD; dạng dùng tại chỗ loại theo tên." },
  DENGUE_ADMISSION_NO_CRITERIA: { status: "PARTIAL", checked_at: D, gaps: "Lý do xã hội (sống một mình, nhà xa, gia đình không theo dõi được), không uống được, dấu hiệu cảnh báo xuất hiện sau khi nhập viện không có trong dữ liệu; cần tuổi (ngày sinh)." },
  LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm khoảng cách giữa hai hồ sơ (14 đến dưới 90 ngày; dưới 14 ngày coi là cùng đợt tiêm nhiều ngón); \"không quá ba đợt/năm\" do quy tắc TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR đếm; nhận diện thủ thuật tiêm theo tên khi ca có M65.3." },
  DM_STATIN_WITH_FIBRATE: { status: "PARTIAL", checked_at: D, gaps: "Ngoại lệ cần cả triglycerid và HDL-C: QARICA chỉ xét mã E78.1–E78.3 hoặc kết quả triglycerid trên 2,3 (không biết đơn vị, không đọc HDL-C); cùng ngày y lệnh trong cùng hồ sơ; gemfibrozil để quy tắc tương tác QĐ 5948 bắt." },
  DM_REFILL_BEFORE_SUPPLY_END: { status: "PARTIAL", checked_at: D, gaps: "So theo mã thuốc giữa các hồ sơ ngoại trú của cùng người bệnh; đổi liều, mất thuốc, khám lại vì bất thường không có trong dữ liệu; cần số ngày dùng thuốc và ngày y lệnh." },
  DENGUE_NS1_LATE: { status: "PARTIAL", checked_at: D, gaps: "Không có ngày khởi phát bệnh; chỉ bắt mốc chắc chắn (thực hiện từ 7 ngày sau ngày vào viện); bỏ sót NS1 làm muộn ở ngoại trú và ca vào viện đã muộn." },
  DENGUE_PARACETAMOL_OVER_4G: { status: "PARTIAL", checked_at: D, gaps: "Trẻ em chỉ xét khi có cân nặng (CAN_NANG); người lớn dùng mốc 4 g/ngày, có cân nặng thì thêm mốc 60 mg/kg; liều ngày tính từ hàm lượng × số lượng ÷ số ngày dùng, nội trú cộng theo ngày y lệnh; dạng mg/ml không tính." },
  LAB_INTERVAL_DM_DENTAL_EXAM_365D: { status: "PARTIAL", checked_at: D, gaps: "\"Tùy tình trạng người bệnh\" không kiểm được; nhận diện công khám RHM theo tên; loại hồ sơ có mã bệnh răng miệng, chấn thương hàm mặt, u vùng miệng; so ngày y lệnh giữa hai hồ sơ." },
  DM_GESTATIONAL_ADMISSION_NO_CRITERIA: { status: "PARTIAL", checked_at: D, gaps: "Cần kết quả glucose trong XML (không có thì không kết luận); không phân biệt glucose đói hay sau ăn nên dùng mốc 6,9 cho mọi kết quả (đơn vị mg/dL thì không bao giờ bắt); dao động glucose, kiểm soát bằng chế độ ăn, bất thường thai không ghi mã thì không thấy." },
  DENGUE_IV_FLUID_NO_WARNING: { status: "PARTIAL", checked_at: D, gaps: "Uống kém, Hct tăng, nôn không ghi mã thì không thấy; dịch truyền nhận theo tên (Ringer; NaCl 0,9%, glucose 5% từ 250 ml), chai nhỏ pha thuốc không xét; thể tích, tốc độ truyền theo cân nặng không có trong XML." },
  TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR: { status: "PARTIAL", checked_at: D, gaps: "Không biết ngón nào được tiêm (tiêm ngón khác nhau vẫn bị đếm); gộp các ngày tiêm cách nhau dưới 14 ngày thành một đợt; nhận diện thủ thuật theo tên khi ca có M65.3." },
  TRIGGER_FINGER_STEROID_CONTRA: { status: "PARTIAL", checked_at: D, gaps: "Nhiễm khuẩn tại chỗ chỉ biết qua mã ICD; thuốc chống đông nhận theo tên, trong cùng hồ sơ hoặc đơn ngoại trú còn hạn; không bắt tăng huyết áp, ĐTĐ, loét dạ dày (chống chỉ định tương đối cần điều trị, theo dõi)." },
};

export const LOGIC_REV_EXT: Record<string, number> = {
  LAB_INTERVAL_LIPID_PANEL_60D: 3,
  LAB_INTERVAL_CBC_180D_CHRONIC: 3,
  LAB_INTERVAL_HBA1C_90D: 3,
  LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG: 2,
  LAB_NEED_PRO_BNP_NO_HEART_FAILURE: 2,
  LAB_NEED_LIPID_PANEL_NO_DISORDER: 2,
  CDHA_INTERVAL_ECG_90D_CHRONIC: 3,
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: 2,
  LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D: 2,
};
