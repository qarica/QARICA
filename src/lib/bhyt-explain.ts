import { DVKT_RULE_GUIDE } from "./bhyt-dvkt-rules";
import { withGuidelineRef } from "./bhyt-rule-guideline-refs";

// Diễn giải một ca rà soát BHYT bằng ngôn ngữ nghiệp vụ: "vì sao" và "cần làm gì".
// Thuần hàm, không phụ thuộc tổ chức/năm; mã quy tắc lạ rơi về hướng dẫn chung.

export type CaseGuide = { title: string; todo: string };

const GENERIC_TODO = "Đối chiếu hồ sơ theo mô tả, rồi giải trình (nếu đúng) hoặc điều chỉnh trên HIS.";

const GUIDES: Record<string, CaseGuide> = {
  ...DVKT_RULE_GUIDE,
  BED_STATISTICAL_EXCESS: { title: "Giường thống kê thừa", todo: "Tổng ngày giường (nhân tỷ lệ) không vượt ngày ra − ngày vào + 1; bỏ các dòng giường thừa hoặc điều chỉnh ngày ra/vào." },
  BED_SHORT_STAY: { title: "Giường cho đợt nằm viện ngắn", todo: "≤ 4 giờ: không tính tiền giường (tính khám + DVKT + thuốc). Trên 4 giờ đến dưới 24 giờ: chỉ 01 giường (TT 39/2024)." },
  BED_SURGICAL_PRICE_BEFORE_SURGERY: { title: "Giá giường ngoại khoa trước ngày phẫu thuật", todo: "Thời gian điều trị trước phẫu thuật áp giá giường nội khoa (TT 39/2024 Điều 4c khoản 14). Đối chiếu ngày mổ thực tế và ca đã mổ ở cơ sở khác trước đó." },
  BED_SURGICAL_PRICE_NO_PROCEDURE: { title: "Giá giường ngoại khoa khi ca không có phẫu thuật/thủ thuật", todo: "Đối chiếu: người bệnh có thể mổ ở cơ sở khác rồi chuyển đến (giá ngoại khoa còn áp dụng tối đa 10 ngày sau mổ). Nếu không, áp giá giường nội khoa." },
  BED_SURGICAL_PRICE_OVER_10_DAYS: { title: "Giá giường ngoại khoa quá 10 ngày sau phẫu thuật", todo: "Giá ngày giường ngoại khoa/bỏng chỉ áp dụng tối đa 10 ngày sau phẫu thuật (kể cả khi chuyển khoa nội); từ ngày thứ 11 áp giá giường nội khoa. Đối chiếu ngày phẫu thuật, đợt phẫu thuật mới và chuyển viện (ngày mổ ở cơ sở trước). Chưa tính tiền vì không biết giá giường nội khoa của cơ sở." },
  BED_MULTI_DEPT_DAY_OVER: { title: "Nhiều khoa trong ngày tính vượt mức", todo: "Người bệnh chuyển ≥ 2 khoa trong ngày: mỗi khoa ½ ngày (số lượng 0,5, TYLE_TT_DV 100; khoa còn lại số lượng 0). Đối chiếu giờ nằm từng khoa và sửa số lượng." },
  REF_STAFF_NOT_BHYT_REGISTERED: { title: "Người thực hiện chưa đăng ký KCB BHYT", todo: "Đối chiếu danh sách nhân sự đã gửi BHXH và ngày hiệu lực; nếu thiếu đăng ký thì bổ sung đăng ký/giải trình, không tự kết luận xuất toán." },
  REF_STAFF_REG_DEPT_MISMATCH: { title: "Người thực hiện đăng ký ở khoa khác", todo: "So khoa trong Mẫu 02 với XML3.MA_KHOA (khoa thực hiện, đã chuẩn hoá K03=K3). Đối chiếu phân công thực tế, quyết định luân chuyển/tăng cường/trực. Chỉ cảnh báo, không tính tiền (Hỏi đáp nghiệp vụ BHYT 2026 Câu 76 không kiểm khoa)." },
  REF_STAFF_REG_TIME_OUTSIDE: { title: "Thực hiện ngoài khung giờ đăng ký", todo: "Đối chiếu lịch trực/tăng cường; nếu có thật thì cập nhật đăng ký khung giờ. Căn cứ: Hỏi đáp nghiệp vụ BHYT 2026 Câu 76, 77 (ngoài thời gian đăng ký bị từ chối, trừ cấp cứu theo khoản 3 Điều 36 Luật KCB; bắt đầu trong giờ mà kết thúc sau giờ thì không từ chối) và Câu 78 (giờ trực không bị từ chối)." },
  BED_FOLDING_FULL_PRICE: { title: "Băng ca/giường gấp tính nguyên giá", todo: "Giường mã K áp 50% giá ngày giường (TYLE_TT_DV = 50); sửa tỷ lệ hoặc mã giường." },
  BED_NO_CARE_DAY: { title: "Ngày giường không có chăm sóc y tế", todo: "Chỉ tính ngày giường khi trong ngày có thuốc/DVKT; điều chỉnh số ngày giường." },
  BED_EARLY_DISCHARGE: { title: "Ra viện sớm vẫn tính giường ngày cuối", todo: "Rà bệnh án: ra viện trước 9 giờ và không còn y lệnh ngày ra thì bỏ ngày giường cuối." },
  BED_SHARED_UNDERPAID_RATIO: { title: "Giường nằm ghép chưa tính 50%/33% (CV 644)", todo: "Đối chiếu bệnh án và sơ đồ giường: nếu thực tế 2 người/1 giường thì TYLE_TT_DV = 50, từ 3 người = 33. Nếu khoa còn giường trống thì giải trình (CV 644 chỉ căn cứ trùng mã giường > 4 giờ) hoặc sửa lại mã giường." },
  BED_OVER_CAPACITY: { title: "Số người nằm giường vượt giường thực kê", todo: "Phần vượt phải ghi nằm ghép: 2 người TYLE_TT_DV = 50, từ 3 người = 33 (nằm chung ≥ 4 giờ); hoặc kiểm tra lại mã khoa/số giường trong Mẫu 01." },
  BED_DELIVERY_OVER_NORM: { title: "Giường đẻ/mổ lấy thai vượt định mức", todo: "Định mức đẻ thường 3 ngày, mổ lấy thai 5–7 ngày; giải trình biến chứng nếu kéo dài." },
  EXAM_IN_INPATIENT_WARD: { title: "Công khám tại khoa nội trú hoặc sau giờ vào nội trú", todo: "Hồ sơ nội trú (MA_LOAI_KCB 03/04): công khám chỉ hợp lệ khi khám tại Khoa Khám bệnh và trước giờ vào nội trú. Khám ngoại trú rồi mới nhập viện (MA_LOAI_KCB '01;03') trước giờ vào nội trú thì hợp lệ. Nếu khám tại khoa nội trú hoặc sau giờ vào nội trú thì không thanh toán công khám (TT 39/2024 Điều 4b khoản 1)." },
  EXAM_EMERGENCY_ADMIT: { title: "Công khám của người bệnh cấp cứu", todo: "TT 39/2024 Điều 4b khoản 1: chỉ không thanh toán tiền khám khi người bệnh không đăng ký khám tại khoa khám bệnh mà vào thẳng khoa lâm sàng. Đối chiếu luồng đăng ký khám trên HIS; chưa có dữ liệu thì chưa kết luận và không tính tiền." },
  EXAM_PICKUP_ONLY: { title: "Công khám khi chỉ nhận thuốc theo hẹn", todo: "Loại KCB nhận thuốc theo hẹn không tính tiền khám; sửa loại KCB hoặc bỏ dòng khám." },
  EXAM_OVER_CAPACITY: { title: "Bác sĩ khám vượt 65 lượt/ngày", todo: "Từ lượt 66 chỉ thanh toán 50% giá khám; kiểm tra mã bác sĩ hoặc điều chỉnh tỷ lệ." },
  EXAM_AFTER_INPATIENT: { title: "Công khám ngay sau nội trú", todo: "Người bệnh ra nội trú được cấp thuốc tiếp ≤ 7 ngày không tính tiền khám cho đợt ngoại trú đó." },
  DQ_RESULT_BEFORE_ORDER: { title: "Kết quả có trước y lệnh", todo: "Đối chiếu giờ y lệnh và giờ trả kết quả trên HIS/LIS; sửa thời điểm sai trước khi gửi cổng (Tiết 2.6 Khoản 2 Điều 21 QĐ 3618/QĐ-BHXH)." },
  DQ_RESULT_AFTER_DISCHARGE: { title: "Kết quả có sau thời điểm ra viện", todo: "Nếu là kết quả đánh giá điều trị thì bổ sung đầy đủ và gửi hồ sơ thay thế; nếu không thì kiểm tra giờ ra viện hoặc giờ trả kết quả." },
  DQ_ORDER_OUTSIDE_STAY: { title: "Y lệnh ngoài thời gian đợt điều trị", todo: "Kiểm tra giờ vào/ra viện và giờ y lệnh; sửa thời điểm sai hoặc loại dịch vụ không thuộc đợt này." },
  DQ_ADMIT_AFTER_DISCHARGE: { title: "Ngày vào sau ngày ra", todo: "Sửa lại ngày giờ vào/ra trên HIS trước khi gửi cổng." },
  DQ_CLS_NO_RESULT_DATE: { title: "Cận lâm sàng không có ngày kết quả", todo: "Bổ sung NGAY_KQ từ LIS/PACS; dịch vụ không có ngày kết quả có thể bị giảm trừ." },
  DQ_INVALID_GENDER: { title: "Giới tính mã hóa sai", todo: "Mã hóa lại giới tính: 1 nam, 2 nữ, 3 chưa xác định (QĐ 4210/QĐ-BYT)." },
  DQ_ZERO_TREAT_DAYS: { title: "Số ngày điều trị bằng 0", todo: "Nội trú: SO_NGAY_DTRI = ngày ra − ngày vào, cộng 1 theo các trường hợp đặc biệt; ngoại trú ghi số ngày thực tế (CV 7464/BYT-BH)." },
  DQ_EXAM_AFTER_DEATH: { title: "Chi phí sau ngày tử vong", todo: "Kiểm tra có nhầm mã người bệnh/thẻ không; nếu đúng là sau tử vong thì không có căn cứ thanh toán BHYT, cần điều chỉnh." },
  DUPLICATE_ITEM: { title: "Chỉ định lặp trong cùng ca", todo: "Kiểm tra có chỉ định 2 lần thật không; nếu nhập trùng thì điều chỉnh bỏ dòng thừa trên HIS." },
  HD_WITH_HDF_SAME_DAY: { title: "HD và HDF Online cùng ngày", todo: "HDF thay một buổi HD: bỏ dòng HD cùng buổi, hoặc giải trình có 2 buổi riêng." },
  HD_WITH_HDF_SAME_CASE: { title: "Thận nhân tạo thường quy và HDF Online trong cùng hồ sơ", todo: "Hồ sơ có cả HDF Online và chạy thận thường, chưa vượt 12 buổi. BHXH có xuất toán dạng này: kiểm tra chỉ định HDF Online (nhánh chỉ định, xét nghiệm), lịch chạy và giải trình nếu đúng chỉ định." },
  HD_DAILY_OVER_CAPACITY: { title: "Số ca thận nhân tạo trong ngày vượt công suất máy", todo: "Đếm ca thận nhân tạo thường quy theo ngày thực hiện trên cả lô (không đếm ca cấp cứu và HDF Online), so với 35 máy × 3 ca = 105 ca/ngày. Đối chiếu lịch chạy máy, sổ theo dõi và ngày thực hiện trên HIS; sửa ngày thực hiện nếu nhập sai." },
  HD_HDF_MONTH_OVER_12: { title: "Có HDF Online mà tổng buổi lọc máu trong tháng vượt 12", todo: "Đếm theo hồ sơ (một đợt lọc máu khoảng 1 tháng; hồ sơ dài hơn 35 ngày thì theo từng tháng). Tháng chuẩn 12 buổi; có HDF thì còn 11 buổi chạy thường + 1 HDF. Đối chiếu lịch chạy, bỏ buổi thận nhân tạo tính thêm hoặc giải trình chỉ định riêng." },
  ENT_ENDOSCOPY_WITH_EAR_WAX: { title: "Nội soi TMH tính cùng lấy nút biểu bì", todo: "Chỉ tính 01 công lấy nút biểu bì; bỏ công nội soi hoặc giải trình có chỉ định riêng." },
  EXAM_VISIT_RATIO_SCALE: { title: "Công khám từ lần thứ 3 trong ca thanh toán cao hơn thang tỷ lệ", todo: "QĐ 3556 (sửa đổi TYLE_TT_DV): tiền khám ghi 100 cho lần 1, 30 cho lần 2–4, 10 cho lần 5, 0 từ lần 6. Lần 2 do quy tắc khám chuyên khoa thứ hai xử lý. Thứ tự lần theo thời điểm y lệnh; số lần là cận dưới theo dòng có trong file. Chỉ là cảnh báo cần đối chiếu: định nghĩa \"lần khám\" (đợt/ca) cần xác nhận với hồ sơ." },
  EXAM_SECOND_SPECIALTY_FULL_PRICE: { title: "Khám chuyên khoa thứ hai trong cùng lần đến khám thanh toán trên 30% giá", todo: "TT 39/2024/TT-BYT Điều 4b khoản 3: cùng một lần đến khám tại một cơ sở, khám thêm chuyên khoa khác thì từ lần thứ 02 chỉ tính 30% giá khám, tổng tối đa 02 lần giá khám. Đối chiếu tỷ lệ thanh toán trên HIS; chỉ giữ 100% nếu là lượt khám mới độc lập (khác đợt, hoặc cấp cứu)." },
  EXAM_WITH_ENT_ENDOSCOPY: { title: "Công khám TMH cùng ngày nội soi TMH", todo: "Nếu bác sĩ dùng máy nội soi để khám thì chỉ thanh toán tiền khám, không tính nội soi." },
  SINUS_SURGERY_WITH_NASAL_POLYP: { title: "Cắt polyp mũi cùng ngày mở xoang", todo: "Chỉ tính thêm khi polyp mũi là tổn thương độc lập, có ghi nhận riêng trong hồ sơ." },
  THYROID_US_WITH_NECK_US: { title: "Siêu âm hạch cổ cùng ngày siêu âm tuyến giáp", todo: "Chỉ giữ khi có hội chẩn và lý do rõ trong hồ sơ; nếu không thì bỏ dòng siêu âm hạch." },
  TECHNIQUE_NOT_APPROVED_FOR_DEPT: { title: "Kỹ thuật chưa được duyệt cho khoa thực hiện", todo: "Xét khoa thực hiện (XML3.MA_KHOA), không xét khoa chỉ định. Khoa xin duyệt kỹ thuật (QLCL cập nhật danh mục) hoặc giải trình." },
  XML_DEPT_MAPPING_WARNING: { title: "HIS xuất khoa chỉ định thay khoa thực hiện cho CLS", todo: "Dòng CLS ghi khoa khám bệnh ở XML3.MA_KHOA nhưng người thực hiện thuộc khoa CLS. Sửa ánh xạ khoa trên HIS; không tính tiền." },
};

// Nhóm lỗi BHXH có hướng dẫn riêng (theo tên sheet/chuyên đề của phần mềm Giám sát).
const BHXH_GUIDES: { re: RegExp; guide: CaseGuide }[] = [
  { re: /^KT251/, guide: {
    title: "Giường nằm ghép thanh toán sai tỷ lệ (KT251)",
    todo: "Giường dùng chung từ 4 giờ trở lên chỉ được thanh toán 50% (ghép 2 người) hoặc 33% (ghép 3 người trở lên). Đối chiếu giờ vào/ra từng người trên cùng mã giường; nếu thực tế không ghép thì giải trình kèm sơ đồ giường, nếu đúng ghép thì điều chỉnh tỷ lệ trên HIS.",
  } },
];

export function caseGuide(ruleCode: string | null | undefined, sourceFile?: string | null): CaseGuide | null {
  if (!ruleCode) return null;
  // Căn cứ phác đồ Bộ Y tế hiện hành nối vào "Cần làm" của quy tắc (Chi tiết phát hiện, Excel, màn hình Quy tắc).
  if (GUIDES[ruleCode]) return { ...GUIDES[ruleCode], todo: withGuidelineRef(ruleCode, GUIDES[ruleCode].todo) };
  const m = /^BHXH_(.+?)(?:_RESULTS)?$/.exec(ruleCode);
  if (m) {
    const sheet = m[1];
    const special = BHXH_GUIDES.find((g) => g.re.test(sheet));
    if (special) return special.guide;
    return {
      title: `BHXH báo lỗi nhóm ${sheet}`,
      todo: `Mở sheet "${sheet} Results"${sourceFile ? ` trong file ${sourceFile}` : " trong file BHXH gửi"} để xem lý do chi tiết, rồi giải trình hoặc điều chỉnh hồ sơ.`,
    };
  }
  return { title: ruleCode, todo: GENERIC_TODO };
}

export const RISK_ICON: Record<string, string> = { HIGH: "🔴", MEDIUM: "🟡", LOW: "⚪" };
