import { normHeader } from "./technique-sources";

/**
 * Liên kết thư viện chuyên đề (bhyt_review_topics, do tổ chức nạp) ↔ quy tắc runtime (buildRuleCatalog).
 * Hàm thuần, không phụ thuộc một bệnh viện/năm. Quan hệ nhiều–nhiều.
 *
 * Ba mức liên kết (strength), KHÔNG mức nào là "đã nghiệm thu pháp lý":
 *  - CURATED   : đã đọc nội dung chuyên đề đối chiếu với nhãn/logic quy tắc và ghi tay trong CURATED_LINKS (khóa theo mã chuyên đề).
 *  - CANDIDATE : ứng viên tự động — cùng họ nghiệp vụ (nhóm/loại mã) và trùng từ khóa đặc trưng của nhãn quy tắc. Cần người xác nhận.
 *  - (không có liên kết) → trạng thái do căn cứ/dữ liệu của chính chuyên đề quyết định.
 *
 * Trạng thái chuyên đề (status):
 *  - COVERED       : có liên kết CURATED mức đầy đủ.
 *  - PARTIAL       : có liên kết CURATED nhưng quy tắc chỉ bắt một phần điều kiện của chuyên đề (ghi `note`).
 *  - CANDIDATE     : chỉ có ứng viên tự động, chưa ai xác nhận.
 *  - NEEDS_DATA    : chuyên đề "có điều kiện" nhưng chưa có danh sách mã điều kiện (cost_codes rỗng) → chưa thi hành được dù có/không có quy tắc ứng viên.
 *  - NO_RULE       : đủ căn cứ (có căn cứ pháp lý/quy tắc giám định) nhưng chưa có quy tắc runtime.
 *  - MISSING_BASIS : chuyên đề không có căn cứ pháp lý lẫn quy tắc giám định → chưa thể dựng quy tắc.
 */
export type LinkStrength = "CURATED" | "CANDIDATE";
export type TopicLinkStatus = "COVERED" | "PARTIAL" | "CANDIDATE" | "NEEDS_DATA" | "NO_RULE" | "MISSING_BASIS";
export const TOPIC_LINK_STATUS_LABEL: Record<TopicLinkStatus, string> = {
  COVERED: "Đã có quy tắc", PARTIAL: "Bao phủ một phần", CANDIDATE: "Có ứng viên, chờ xác nhận", NEEDS_DATA: "Thiếu dữ liệu cấu hình", NO_RULE: "Chưa có quy tắc", MISSING_BASIS: "Thiếu căn cứ",
};
export const TOPIC_LINK_STATUSES = Object.keys(TOPIC_LINK_STATUS_LABEL) as TopicLinkStatus[];

export type LinkTopic = { topic_key: string; code: string | null; group_name: string | null; name: string; audit_rule?: string | null; legal_basis?: string | null; payment_basis?: string | null; cost_codes?: string[] };
export type LinkRule = { code: string; label: string; topic?: string; config?: string };
export type TopicRuleLink = { rule_code: string; strength: LinkStrength; coverage?: "FULL" | "PARTIAL"; score?: number; note?: string };
export type LinkedTopic = { topic_key: string; code: string | null; status: TopicLinkStatus; links: TopicRuleLink[]; duplicate_cluster: string | null };

// ── Liên kết đã đọc nội dung (khóa theo mã chuyên đề). Chỉ thêm khi nhãn/logic quy tắc thật sự khớp điều kiện chuyên đề. ──
type Curated = { rules: { code: string; coverage: "FULL" | "PARTIAL"; note?: string }[] };
const c = (code: string, coverage: "FULL" | "PARTIAL" = "FULL", note?: string) => ({ code, coverage, note });
export const CURATED_LINKS: Record<string, Curated> = {
  "TH.SQ.0005": { rules: [c("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA", "PARTIAL", "Quy tắc kiểm ICD đau thắt ngực (I20, I25); điều kiện \"ổn định, chưa kiểm soát đầy đủ/không dung nạp liệu pháp khác\" không có trong dữ liệu dòng chi phí — cần đối chiếu hồ sơ."), c("DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED", "PARTIAL", "Chống chỉ định Parkinson (G20), suy thận nặng (N18.4) theo danh mục khoa Dược.")] },
  "TG.TK.0001": { rules: [c("BED_STATISTICAL_EXCESS")] },
  "TG.TK.0002": { rules: [c("BED_SHORT_STAY")] },
  "TG.TK.0003": { rules: [c("BED_SHARED_UNDERPAID_RATIO")] },
  "TG.TK.0004": { rules: [c("BED_OVER_CAPACITY", "PARTIAL", "Quy tắc so số người nằm trong ngày với số giường thực kê; chưa so giường thực kê với số giường phê duyệt (cần số giường phê duyệt theo khoa).")] },
  "TG.AG.0002": { rules: [c("BED_SURGICAL_PRICE_BEFORE_SURGERY"), c("BED_SURGICAL_PRICE_OVER_10_DAYS", "PARTIAL", "Chỉ cảnh báo từ ngày mổ+11 (bảo thủ); thiếu lịch sử ngày đã hưởng giá ngoại khoa ở cơ sở khác/lần mổ trước (kiểm toán độc lập đợt 01).")] },
  "TG.AG.0003": { rules: [c("BED_SURGICAL_PRICE_NO_PROCEDURE")] },
  "TG.AG.0004": { rules: [c("BED_NO_CARE_DAY", "PARTIAL", "Căn cứ pháp lý của quy tắc ngày giường không chăm sóc chưa rõ (REVIEW_REQUIRED).")] },
  "TG.AG.0007": { rules: [c("BED_FOLDING_FULL_PRICE", "PARTIAL", "TT 39/2024 Điều 4c khoản 13 (băng ca/giường gấp = 50%) đã đối chiếu; nhưng nhận diện giường qua mã \"K\" theo QĐ 4750 và trường tỷ lệ thanh toán chưa đối chiếu với bản chính thức/HIS (REVIEW_REQUIRED).")] },
  "TG.KH.0005": { rules: [c("BED_DELIVERY_OVER_NORM", "PARTIAL", "Định mức ngày giường đẻ chưa có căn cứ xác minh (REVIEW_REQUIRED).")] },
  "TG.KH.0006": { rules: [c("BED_DELIVERY_OVER_NORM", "PARTIAL", "Định mức ngày giường mổ lấy thai chưa có căn cứ xác minh (REVIEW_REQUIRED).")] },
  "TG.KH.0008": { rules: [c("BED_NO_CARE_DAY", "PARTIAL", "Quy tắc bắt ngày không có thuốc/DVKT; chưa phân biệt 'thuốc đơn giản'.")] },
  "TG.KH.0011": { rules: [c("BED_EARLY_DISCHARGE", "PARTIAL", "Căn cứ pháp lý của quy tắc ra viện trước 9 giờ chưa rõ (REVIEW_REQUIRED).")] },
  "DL.KH.0003": { rules: [c("DQ_EXAM_AFTER_DEATH")] },
  // Công khám — đối chiếu mô tả quy tắc giám định của chuyên đề với nhãn/logic quy tắc (bhyt-inpatient-rules.ts), 17/12/2026.
  "TK.KH.0001": { rules: [c("EXAM_REPEATED_SPECIALTY", "PARTIAL", "Quy tắc bắt công khám lặp trong đợt cho RHM/YHCT/PHCN; điều kiện \"điều trị tủy răng lần sau\" cần đối chiếu hồ sơ.")] },
  "TK.TK.0001": { rules: [c("EXAM_REPEATED_SPECIALTY")] },
  "TK.CN.0001": { rules: [c("EXAM_WITH_ENT_ENDOSCOPY")] },
  "DL.SQ.0010": { rules: [c("EXAM_OVER_CAPACITY", "PARTIAL", "Quy tắc đếm theo bác sĩ/ngày; cần mã bác sĩ ở dòng khám.")] },
  "TK.SQ.0003": { rules: [c("EXAM_AFTER_INPATIENT")] },
  "TK.SQ.0001": { rules: [c("EXAM_EMERGENCY_ADMIT", "PARTIAL", "Đã xử lý ngoại lệ ≤ 04 giờ (Điều 4c khoản 1 điểm c) theo thời gian khoa cấp cứu hoặc tổng thời gian nằm (≤ 240 phút); thiếu trường luồng đăng ký khám (tên khoa KHÔNG được coi là bằng chứng) nên luôn là REVIEW, không kết luận, không tính tiền.")] },
  "KT223": { rules: [c("EXAM_EMERGENCY_ADMIT", "PARTIAL", "Đã xử lý ngoại lệ ≤ 04 giờ (Điều 4c khoản 1 điểm c) theo thời gian khoa cấp cứu hoặc tổng thời gian nằm (≤ 240 phút); thiếu trường luồng đăng ký khám (tên khoa KHÔNG được coi là bằng chứng) nên luôn là REVIEW, không kết luận, không tính tiền.")] },
  "TK.SQ.0006": { rules: [c("EXAM_PICKUP_ONLY")] },
  "TQ.SQ.0004": { rules: [c("EXAM_IN_INPATIENT_WARD", "PARTIAL", "Ngoại lệ Điều 4b khoản 2 cần luồng đăng ký khám (không có trong XML, tên khoa không phải bằng chứng) → luôn REVIEW LOW không tiền; không PASS/FAIL.")] },
  "DV.KC.0001": { rules: [c("EXAM_CHRONIC_UNDER_3W", "PARTIAL", "Quy tắc xét công khám ĐTĐ/THA cách lần trước ≤ 3 tuần; chuyên đề giảm trừ cả chi phí KCB (không gồm thuốc), cần đối chiếu phạm vi giảm trừ.")] },
};

// Liên kết theo khóa chuyên đề (topic_key = tên chuẩn hóa) cho chuyên đề không có mã (125/126 chuyên đề DVKT có điều kiện). Đối chiếu 17/12/2026: mỗi quy tắc đã tồn tại và chạy theo TÊN dịch vụ/ICD trong engine DVKT, không phụ thuộc cost_codes; FULL chỉ khi quy tắc kiểm đúng toàn bộ điều kiện đọc từ payment_basis.
export const CURATED_LINKS_BY_KEY: Record<string, Curated> = {
  "dvkt co dieu kien bom rua phe quan": { rules: [c("DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY", "FULL")] },
  "dvkt co dieu kien cac dich vu ky thuat phuc hoi chuc nang": { rules: [c("DVKT_REHAB_DAILY", "PARTIAL", "Quy tắc đếm số kỹ thuật PHCN/ngày; tách nhóm vật lý trị liệu ≤4 và nhóm khác ≤3 cần đối chiếu từng mã.")] },
  "cac dich vu ky thuat sieu am trong long mach hoac do du tru luu luong dong mach vanh ffr sieu am trong long mach vanh ivus do phan suat du tru luu luong vanh ffr sieu am noi mach": { rules: [c("DVKT_CORONARY_SUPPORT", "FULL")] },
  "dvkt co dieu kien cac dvkt cham te": { rules: [c("DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY", "FULL")] },
  "dvkt co dieu kien cac dvkt phuc hoi chuc nang": { rules: [c("DVKT_REHAB_DAILY", "PARTIAL", "Quy tắc đếm số kỹ thuật PHCN/ngày; tách nhóm vật lý trị liệu ≤4 và nhóm khác ≤3 cần đối chiếu từng mã.")] },
  "dvkt co dieu kien chup cat lop vi tinh 64 day den 128 day": { rules: [c("CDHA_CT64_MULTI_PER_DAY", "PARTIAL", "Quy tắc chỉ bắt nhiều lần/ngày; danh sách chỉ định cần hồ sơ.")] },
  "dvkt co dieu kien chup cat lop vi tinh dong mach vanh": { rules: [c("LAB_NEED_CORONARY_CT_NO_DX", "PARTIAL", "Quy tắc kiểm ICD; điều kiện kết quả gắng sức/siêu âm cần hồ sơ.")] },
  "chup cong huong tu benh ly co tim co tiem thuoc tuong phan": { rules: [c("LAB_NEED_CARDIAC_MRI_MYOCARDIUM", "PARTIAL", "Quy tắc kiểm ICD; điều kiện lâm sàng (EF, sống còn cơ tim) cần hồ sơ.")] },
  "dvkt co dieu kien chup cong huong tu dong mach vanh": { rules: [c("LAB_NEED_CORONARY_MRI", "PARTIAL", "Quy tắc kiểm ICD; chỉ định chi tiết cần hồ sơ.")] },
  "chup cong huong tu gan voi chat tuong phan dac hieu mo": { rules: [c("LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI", "PARTIAL", "Quy tắc kiểm có MRI gan thường trong ca; điều kiện \"không xác định được bản chất khối u\" cần hồ sơ/kết quả CĐHA.")] },
  "chup cong huong tu tim danh gia cac benh ly tim bam sinh": { rules: [c("LAB_NEED_CARDIAC_MRI_CONGENITAL", "PARTIAL", "Quy tắc kiểm ICD tim bẩm sinh; điều kiện \"từ 2 thương tổn\"/\"thăm dò thường không đủ\" cần hồ sơ.")] },
  "chup cong huong tu tim danh gia cac benh ly tim bam sinh co tiem thuoc tuong phan": { rules: [c("LAB_NEED_CARDIAC_MRI_CONGENITAL", "PARTIAL", "Quy tắc kiểm ICD tim bẩm sinh; điều kiện \"từ 2 thương tổn\"/\"thăm dò thường không đủ\" cần hồ sơ.")] },
  "chup cong huong tu tim danh gia khuech tan suc cang": { rules: [c("LAB_NEED_CARDIAC_MRI_MYOCARDIUM", "PARTIAL", "Quy tắc kiểm ICD; điều kiện lâm sàng (EF, sống còn cơ tim) cần hồ sơ.")] },
  "dvkt co dieu kien chup dong mach vanh": { rules: [c("LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX", "PARTIAL", "Quy tắc kiểm ICD thiếu máu cơ tim; các chỉ định a–i cần hồ sơ.")] },
  "chup va nut mach dieu tri chay mau mui so hoa xoa nen": { rules: [c("LAB_NEED_DSA_EPISTAXIS_NO_DX", "PARTIAL", "Quy tắc kiểm ICD; nguyên nhân chảy máu mũi cần hồ sơ.")] },
  "dvkt co dieu kien clostridium nuoi cay dinh danh clostridium difficile mien dich tu dong": { rules: [c("LAB_NEED_C_DIFFICILE_NO_DIARRHEA", "PARTIAL", "Quy tắc kiểm ICD tiêu chảy; điều kiện \"sau điều trị kháng sinh\" cần hồ sơ thuốc.")] },
  "dieu tri bang bon xoay hoac be suc": { rules: [c("DVKT_WHIRLPOOL_OVER_CASE_CAP", "PARTIAL", "Quy tắc bắt vượt 5 lần/lượt; điều kiện bệnh (Sudeck/mỏm cụt đau) cần hồ sơ.")] },
  "dieu tri roi loan nhip tim phuc tap bang song cao tan": { rules: [c("DVKT_COMPLEX_RF_RECORD", "PARTIAL", "Điều kiện \"đã thất bại với sóng cao tần thông thường\" cần hồ sơ.")] },
  "dvkt co dieu kien dinh danh khang the bat thuong": { rules: [c("LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING", "PARTIAL", "Quy tắc kiểm có sàng lọc kháng thể trong ca; kết quả dương tính cần hồ sơ xét nghiệm.")] },
  "dvkt co dieu kien do da ky ho hap": { rules: [c("DVKT_SLEEP_SUPPORT", "PARTIAL", "Quy tắc kiểm mã G47.3.")] },
  "ghep vat lieu thay the da dieu tri vet thuong vet bong": { rules: [c("DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING", "PARTIAL", "Quy tắc bắt thay băng bỏng cùng phẫu thuật bỏng; cần đối chiếu danh sách phẫu thuật bỏng của chuyên đề.")] },
  "khau cam mau that mach mau de cap cuu chay mau trong bong sau": { rules: [c("DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING", "PARTIAL", "Quy tắc bắt thay băng bỏng cùng phẫu thuật bỏng; cần đối chiếu danh sách phẫu thuật bỏng của chuyên đề.")] },
  "dvkt co dieu kien ky thuat su dung ao nep chinh hinh cot song nguc that lung tlso dieu tri cong veo cot song": { rules: [c("DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần/đợt; khoảng cách giữa các đợt (3/6 tháng theo tuổi) chưa kiểm liên ca.")] },
  "dvkt co dieu kien ky thuat su dung ao nep chinh hinh cot song that lung lso dieu tri cong veo cot song": { rules: [c("DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần/đợt; khoảng cách giữa các đợt (3/6 tháng theo tuổi) chưa kiểm liên ca.")] },
  "dvkt co dieu kien ky thuat su dung giay nep chinh hinh dieu tri benh ly ban chan cua nguoi benh dai thao duong": { rules: [c("DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat su dung giay nep chinh hinh dieu tri cac di tat ban chan ban chan bet ban chan lom ban chan veo trong ban chan veo ngoai": { rules: [c("DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần/đợt; khoảng cách 10 ngày giữa các đợt chưa kiểm liên ca.")] },
  "dvkt co dieu kien ky thuat su dung nep ban chan fo": { rules: [c("DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat su dung nep chinh hinh tu the chan tay cho benh nhan sau bong": { rules: [c("DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat su dung nep chinh hinh tu the co cho benh nhan sau bong": { rules: [c("DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat su dung nep co ban chan afo": { rules: [c("DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat su dung nep co ban tay who": { rules: [c("DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần/đợt; khoảng cách 10 ngày giữa các đợt chưa kiểm liên ca.")] },
  "dvkt co dieu kien ky thuat su dung nep dang khop hang swash": { rules: [c("DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 1 lần/đợt; khoảng cách 10 ngày giữa các đợt chưa kiểm liên ca.")] },
  "dvkt co dieu kien ky thuat su dung nep goi co ban chan kapho": { rules: [c("DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 3 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat su dung nep tren goi co khop hang hkafo": { rules: [c("DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 3 lần trong ca; \"lần đầu sử dụng\" liên ca chưa kiểm.")] },
  "dvkt co dieu kien ky thuat tap su dung va dieu khien xe lan": { rules: [c("DVKT_WHEELCHAIR_TRAINING_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 3 lần; điều kiện liệt tủy/nửa người cần hồ sơ.")] },
  "dvkt co dieu kien ky thuat tap tay va ban tay cho nguoi benh liet nua nguoi va liet tuy": { rules: [c("DVKT_REHAB_HAND_VISIT_CAP", "FULL")] },
  "dvkt co dieu kien lam lai thanh am dao tang sinh mon": { rules: [c("DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR", "FULL")] },
  "dvkt co dieu kien lap trinh may tao nhip tim": { rules: [c("DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG", "FULL")] },
  "dvkt co dieu kien rach hoai tu bong giai thoat chen ep": { rules: [c("DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING", "PARTIAL", "Quy tắc bắt thay băng bỏng cùng phẫu thuật bỏng; cần đối chiếu danh sách phẫu thuật bỏng của chuyên đề.")] },
  "dvkt co dieu kien sieu am doppler tim": { rules: [c("DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO", "FULL")] },
  "tam dieu tri nguoi benh trong hoi suc cap cuu bong": { rules: [c("DVKT_BURN_BATH_OVER_CASE_CAP", "PARTIAL", "Phân loại vết bỏng/diện tích bỏng cần hồ sơ.")] },
  "dvkt co dieu kien tap cac chuc nang sinh hoat hang ngay adl voi cac dung cu tro giup thich nghi": { rules: [c("DVKT_ADL_TRAINING_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 10 lần/đợt; giới hạn ≤2 kỹ thuật/ngày chưa kiểm.")] },
  "dvkt co dieu kien tap nuot": { rules: [c("DVKT_SWALLOW_VISIT_COUNT", "FULL"), c("DVKT_SWALLOW_SUPPORT", "PARTIAL", "Điều kiện rối loạn nuốt: kiểm mã R13.")] },
  "dvkt co dieu kien tap tri giac va nhan thuc": { rules: [c("DVKT_COGNITIVE_TRAINING_OVER_CAP", "PARTIAL", "Quy tắc bắt vượt 15 lần; ngưỡng 10 lần cho người từ 6 tuổi chưa kiểm theo tuổi.")] },
  "tham tach sieu loc mau hemodiafiltration offline hdf on line": { rules: [c("DVKT_HDF_ONLINE_FREQUENCY", "PARTIAL", "Quy tắc chỉ nêu tần suất; điều kiện PTH/chỉ định cần hồ sơ.")] },
  "dvkt co dieu kien tho may xam nhap hai phoi doc lap": { rules: [c("DVKT_LUNG_SUPPORT", "FULL")] },
  "tiem botulinum toxine vao co thanh bang quang de dieu tri bang quang tang hoat dong": { rules: [c("DVKT_BLADDER_RECORD", "PARTIAL", "Điều kiện nguyên nhân bàng quang tăng hoạt cần hồ sơ.")] },
  "tiem khop khop gan diem bam gan can canh cot song ngoai mang cung": { rules: [c("DVKT_JOINT_INJECTION_OVER_CASE_CAP", "PARTIAL", "Cần xác minh số vị trí, số mũi, số đợt/12 tháng.")] },
  "dvkt co dieu kien xet nghiem dot bien gen braf": { rules: [c("DVKT_BRAF_RECORD", "PARTIAL", "Điều kiện ung thư đại trực tràng/tuyến giáp cần hồ sơ.")] },
  "dvkt co dieu kien xet nghiem dot bien gen egfr": { rules: [c("DVKT_EGFR_RECORD", "PARTIAL", "Điều kiện ung thư phổi không tế bào nhỏ cần hồ sơ.")] },
  "dvkt co dieu kien xet nghiem dot bien gen kras": { rules: [c("DVKT_KRAS_RECORD", "PARTIAL", "Điều kiện ung thư đại trực tràng cần hồ sơ.")] },
  "dvkt co dieu kien ty le chup cat lop vi tinh 64 day den 128 day": { rules: [c("CDHA_CT64_MULTI_PER_DAY", "PARTIAL", "Quy tắc chỉ bắt nhiều lần/ngày; danh sách chỉ định cần hồ sơ.")] },
  "dvkt co dieu kien ty le tam dieu tri benh nhan bong": { rules: [c("DVKT_BURN_BATH_OVER_CASE_CAP", "PARTIAL", "Phân loại vết bỏng/diện tích bỏng cần hồ sơ.")] },
  "dvkt co dieu kien dien di mien dich huyet thanh": { rules: [c("LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX", "PARTIAL", "Quy tắc kiểm ICD.")] },
  "dvkt co dieu kien dien nao do video": { rules: [c("LAB_NEED_VIDEO_EEG_NO_EPILEPSY", "PARTIAL", "Quy tắc kiểm ICD động kinh.")] },
  "dieu tri bom tac mach truc tiep qua da so hoa xoa nen": { rules: [c("LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX", "PARTIAL", "Quy tắc kiểm ICD dị dạng mạch.")] },
  "dieu tri tiem truc tiep qua da so hoa xoa nen": { rules: [c("LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX", "PARTIAL", "Quy tắc kiểm ICD dị dạng mạch.")] },
  "dvkt co dieu kien dinh luong cd25 il2r hoa tan trong huyet thanh bang ky thuat elisa": { rules: [c("LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT", "PARTIAL", "Quy tắc kiểm ICD/ghép (VBHN 17 đã đọc).")] },
  "dinh luong hba1c mau de xac dinh phac do dieu tri hoac de danh gia ket qua dieu tri benh dai thao duong": { rules: [c("LAB_INTERVAL_HBA1C_90D", "PARTIAL", "Quy tắc kiểm khoảng cách; điều kiện chẩn đoán đái tháo đường cần hồ sơ.")] },
  "dvkt co dieu kien dinh luong pivka": { rules: [c("LAB_NEED_PIVKA_NO_LIVER_TUMOR", "PARTIAL", "Quy tắc kiểm ICD khối u gan; điều kiện AFP < 400 ng/ml và kết quả hình ảnh cần hồ sơ.")] },
  "dvkt co dieu kien dinh luong pro bnp": { rules: [c("LAB_NEED_PRO_BNP_NO_HEART_FAILURE", "PARTIAL", "Quy tắc kiểm ICD suy tim.")] },
  "dvkt co dieu kien dinh luong scc squamous cell carcinoma antigen mau": { rules: [c("LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER", "PARTIAL", "Quy tắc kiểm ICD ung thư tế bào vảy.")] },
  "dinh luong yeu to xiii ten khac dinh luong yeu to on dinh soi huyet": { rules: [c("LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER", "PARTIAL", "Quy tắc kiểm ICD rối loạn đông máu.")] },
  "dvkt co dieu kien dinh type hla cho 1 locus locus a hoac locus b hoac locus c hoac locus dr hoac locus dq bang ky thuat pcrssp": { rules: [c("LAB_NEED_HLA_TYPING_NO_TRANSPLANT", "PARTIAL", "Quy tắc kiểm ICD/chỉ định ghép (VBHN 17 đã đọc).")] },
  "dinh type hla do phan giai cao cho 1 locus locus a hoac locus b hoac locus c hoac locus dr hoac locus dq hoac locus dp bang ky thuat pcr sso": { rules: [c("LAB_NEED_HLA_TYPING_NO_TRANSPLANT", "PARTIAL", "Quy tắc kiểm ICD/chỉ định ghép (VBHN 17 đã đọc).")] },
  "dvkt co dieu kien ha than nhiet chi huy": { rules: [c("LAB_NEED_HYPOTHERMIA_THERAPEUTIC", "PARTIAL", "Điều kiện sau ngừng tuần hoàn cần hồ sơ.")] },
  "dvkt co dieu kien hbv do tai luong realtime pcr hbv do tai luong he thong tu dong": { rules: [c("LAB_INTERVAL_HBV_VIRAL_LOAD_90D", "PARTIAL", "Quy tắc kiểm khoảng cách giữa các lần; lần đầu/điều trị cần hồ sơ.")] },
  "dvkt co dieu kien hcv do tai luong realtime pcr hcv do tai luong he thong tu dong": { rules: [c("LAB_INTERVAL_HCV_VIRAL_LOAD_140D", "PARTIAL", "Quy tắc kiểm khoảng cách giữa các lần; lần đầu/điều trị cần hồ sơ.")] },
  "dvkt co dieu kien loc mau hap phu bang qua loc resin": { rules: [c("LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING", "PARTIAL", "Quy tắc kiểm ICD ngộ độc.")] },
  "nuoi cay cum te bao goc colony forming culture": { rules: [c("LAB_NEED_COLONY_CULTURE_NO_DX", "PARTIAL", "Quy tắc kiểm ICD/chỉ định (VBHN 17 đã đọc).")] },
  "dvkt co dieu kien phat hien gen benh thalassemia bang ky thuat pcr rflp": { rules: [c("LAB_NEED_THALASSEMIA_GENE_TEST", "PARTIAL", "Quy tắc kiểm ICD thalassemia.")] },
  "dvkt co dieu kien phong be than kinh bang phenol de dieu tri co cung co": { rules: [c("LAB_NEED_SPASTICITY_BOTULINUM_PHENOL", "PARTIAL", "Quy tắc kiểm ICD co cứng cơ.")] },
  "dvkt co dieu kien sieu am tim qua thuc quan": { rules: [c("LAB_NEED_TEE_NO_CARDIAC_INDICATION", "PARTIAL", "Quy tắc kiểm ICD/chỉ định tim.")] },
  "su dung oxy cao ap dieu tri vet thuong man tinh": { rules: [c("LAB_NEED_HYPERBARIC_OXYGEN_NO_WOUND", "PARTIAL", "Quy tắc kiểm ICD vết thương; \"không liền sau 6 tuần\" cần hồ sơ.")] },
  "dvkt co dieu kien tham do huyet dong theo phuong phap picco": { rules: [c("LAB_NEED_PICCO_NO_SHOCK", "PARTIAL", "Quy tắc kiểm ICD sốc.")] },
  "dvkt co dieu kien tiem botulinum toxine vao diem van dong de dieu tri co cung co": { rules: [c("LAB_NEED_SPASTICITY_BOTULINUM_PHENOL", "PARTIAL", "Quy tắc kiểm ICD co cứng cơ.")] },
  "xet nghiem phat hien dot bien gen thalassemia bang ky thuat pcr": { rules: [c("LAB_NEED_THALASSEMIA_GENE_TEST", "PARTIAL", "Quy tắc kiểm ICD thalassemia.")] },
  "xet nghiem va chan doan hoa mo mien dich tuy xuong cho mot dau an marker tren may nhuom tu dong": { rules: [c("LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX", "PARTIAL", "Quy tắc kiểm ICD huyết học.")] },
  "dvkt co dieu kien ty le dinh luong bnp": { rules: [c("LAB_NEED_BNP_NO_HEART_FAILURE_RENAL", "PARTIAL", "Quy tắc kiểm ICD suy tim kèm suy thận; thanh toán theo giá DVKT.")] },
};

// Rà 128 ứng viên tự động (17/12/2026): xác nhận (CURATED_LINKS_CONFIRMED, khóa = mã chuyên đề hoặc topic_key) và loại bỏ ứng viên sai nghĩa (REJECTED_CANDIDATES). Ứng viên thuốc theo HDSD giữ nguyên là ứng viên — chưa xác nhận căn cứ pháp lý.
export const REJECTED_CANDIDATES: Record<string, { rules: string[]; why: string }> = {
  "TH88": { rules: ["REF_GRADE_ZOLEDRONIC"], why: "Quy tắc bậc tuyến Zoledronic ≠ điều kiện ghi chú chỉ định" },
  "TH.SC.0050": { rules: ["DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY"], why: "Calci+D3 ≠ Vitamin 3B" },
  "thanh toan dvkt rua bang quang dong thoi dat ong sonde bang quang": { rules: ["DVKT_CATHETER_IN_SURGERY"], why: "Cặp rửa bàng quang+sonde ≠ sonde trong phẫu thuật" },
  "thanh toan thuoc hoat chat galantamin uong khong dung cac truong hop quy dinh phu luc i thong tu so 20 2022 tt byt": { rules: ["DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE"], why: "Quy tắc Galantamin dạng tiêm; chuyên đề là dạng uống" },
  "xn helicobacter pylori ab test mau khong thanh toan do chua thong nhat phien tuong duong": { rules: ["LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY"], why: "Kháng thể H. pylori (huyết thanh) ≠ test nhanh kháng nguyên" },
  "KT01_4": { rules: ["LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC"], why: "Quy tắc cần cấy khi không kháng sinh ≠ cặp nuôi cấy + nhuộm soi" },
  "ure mau chi dinh dong thoi creatinin mau khi khong co benh ly than tiet nieu": { rules: ["LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY"], why: "Quy tắc khoảng cách creatinin 1 năm ≠ ure đồng thời creatinin" },
  "ure mau dong thoi creatinin mau khi khong co benh than tiet nieu": { rules: ["LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY"], why: "Quy tắc khoảng cách creatinin 1 năm ≠ ure đồng thời creatinin" },
  "TH.SC.0013": { rules: ["DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE"], why: "Quy tắc Galantamin dạng tiêm; chuyên đề là dạng uống" },
  "dvkt thuc hien 02 lan cung thoi gian tren 1 bn rua bang quang dat sonde kham nhi 2 lan": { rules: ["DVKT_CATHETER_IN_SURGERY"], why: "Cặp rửa bàng quang+sonde ≠ sonde trong phẫu thuật" },
  "thanh toan phau thuat ngoai khoa cac loai khong thanh toan them dat sonde bang quang": { rules: ["DVKT_PAIR_BLADDER_WASH_WITH_CATHETER"], why: "Sonde trong phẫu thuật ≠ cặp rửa bàng quang+sonde" },
  "TH84": { rules: ["DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY"], why: "Lysin+Vitamin+khoáng ≠ chống chỉ định Vitamin 3B" },
  "alendronat natri cholecalciferol vitamin d3 fosamax plus hop 4 vien 70mg 2800iu": { rules: ["DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY"], why: "Alendronat+D3 không liên quan chống chỉ định Vitamin 3B" },
  "chi dinh can lam sang khong phu hop chan doan chinh": { rules: ["XML_ICD_MAIN_MULTIPLE"], why: "Chỉ định CLS không phù hợp chẩn đoán chính ≠ nhiều mã bệnh chính XML" },
  "DV.CN.0009": { rules: ["DVKT_PAIR_BLADDER_WASH_WITH_CATHETER"], why: "Đặt sonde bàng quang trong phẫu thuật ≠ rửa bàng quang cùng đặt sonde" },
  "dich vu chup cat lop vi tinh so nao khong tiem thuoc can quang theo huong dan tai quy trinh so 29 cua quyet dinh so 25 qd byt ngay 03 01 2013 cua bo y te ve viec ban hanh tai lieu huong dan": { rules: ["DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG"], why: "CT sọ não ≠ lập trình máy tạo nhịp" },
  "dien tim thuong dong thoi sieu am doppler tim qd 3983": { rules: ["DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO"], why: "Điện tim + Doppler tim ≠ Doppler tim + siêu âm tim cản âm" },
  "dvkt co dieu kien sieu am doppler mach mau": { rules: ["DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO"], why: "Doppler mạch máu ≠ Doppler tim" },
  "dvkt ghi dien co quy trinh ky thuat ghi dien co do toc do dan truyen van dong va cam giac cua day than kinh ngoai bien chi tren va chi duoi ban hanh kem theo quyet dinh so 3154 qd byt ngay 2": { rules: ["DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG"], why: "Ghi điện cơ ≠ lập trình máy tạo nhịp" },
  "sieu am doppler tim thieu chi so trong ket qua qd 3983": { rules: ["DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO"], why: "Doppler tim thiếu chỉ số kết quả ≠ cặp Doppler/cản âm" },
  "thanh toan theo muc gia chup cat lop vi tinh co thuoc can quang khi khong su dung thuoc can quang de chup dieu chinh ve muc gia cua dich vu chup cat lop vi tinh khong thuoc can quang": { rules: ["XML_ICD_MAIN_MULTIPLE"], why: "CT có thuốc cản quang ≠ XML mã bệnh chính" },
  "thanh toan thuoc chua hoat chat lysin vitamin khoang chat khong dung cac truong hop quy dinh phu luc i thong tu so 20 2022 tt byt": { rules: ["DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY"], why: "Lysin+Vitamin+khoáng ≠ chống chỉ định Vitamin 3B" },
  "thanh toan thuoc oxy vtyt da mua tu nguon ngan sach nha nuoc cho phong chong dich covid 19 chuyen sang nguon thu dich vu kcb khong dung theo quy dinh tai nghi quyet 129 nd cp ngay 18 8 2023": { rules: ["XML_ICD_MAIN_MULTIPLE"], why: "Thuốc/VTYT mua từ ngân sách ≠ XML mã bệnh chính" },
  "thuc hien dong thoi 2 dvkt sieu am doppler mach mau trong o bung va sieu am o bung theo quy dinh tai cv 4262 bhxh csyt khong thanh toan khi thuc hien dong thoi 02 ky thuat sieu am doppler ma": { rules: ["DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO"], why: "Doppler mạch máu ổ bụng ≠ Doppler tim" },
  "thuoc vitamin k1 trong de thuong mo lay thai": { rules: ["DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY"], why: "Vitamin K1 đẻ thường ≠ chống chỉ định Vitamin 3B" },
};

const NOTE_HDSD = "Căn cứ của quy tắc là hướng dẫn sử dụng (khuyến cáo liều/khoảng cách/chống chỉ định), KHÔNG phải điều kiện thanh toán BHYT: quy tắc chỉ cảnh báo cần đối chiếu, không đủ căn cứ để giảm trừ như chuyên đề nêu; không tính tiền.";
const NOTE_DRUG = "Quy tắc kiểm theo chẩn đoán ICD/điều kiện của hoạt chất; căn cứ là TT 20/2022/hướng dẫn sử dụng chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED) và chưa kiểm các điều kiện khác của chuyên đề (liều, thời gian, hạng BV, tương tác).";
export const CURATED_LINKS_CONFIRMED: Record<string, Curated> = {
  // Thuốc (đợt 5): liên kết chuyên đề ↔ quy tắc thuốc/khoảng cách đã có (khớp hoạt chất/điều kiện); PARTIAL khi căn cứ HDSD/Dược thư chưa đối chiếu bản chính, FULL khi điều kiện khớp trực tiếp (vẫn chưa LEGAL_VERIFIED).
  "thanh toan thuoc co hoat chat sylimarin ma thuoc 40 751 thuoc silygamma carsil 90mg fynkhepar chi dinh su dung khong phu hop voi chi dinh trong to huong dan su dung": { rules: [c("DRUG_INDIC_SILYMARIN_NOT_LIVER", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc tadimax chi dinh su dung khong dung to huong dan su dung chi dinh cho nguoi benh khong co u xo phi dai tlt u xo tu cung": { rules: [c("DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc procoralan 5mg vn 15960 12 vn 15961 12 vn 21893 19 procoralan 7 5mg vn 21894 19 chi dinh su dung khong dung to huong dan su dung ve chong chi dinh": { rules: [c("DRUG_CONTRA_IVABRADINE_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc phalintop vd 24094 16 chi dinh su dung khong dung to huong dan su dung ve chong chi dinh": { rules: [c("DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc caldihasan calcidvn abricotis ma chi phi 40 1033 khong dung huong dan tai to huong dan su dung thuoc ve chong chi dinh": { rules: [c("DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc diacerein": { rules: [c("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG), c("DRUG_AGE_MAX_DIACEREIN", "PARTIAL", NOTE_DRUG)] },
  "thuoc khang sinh ngoai tru cap nhieu dot": { rules: [c("DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc diacerein sai chi dinh": { rules: [c("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG), c("DRUG_AGE_MAX_DIACEREIN", "PARTIAL", NOTE_DRUG)] },
  "thuoc meglumin natri succinat ten thuong mai reamberin": { rules: [c("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS", "PARTIAL", NOTE_HDSD)] },
  "thuoc te me trong co cau phau thuat thu thuat": { rules: [c("LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE", "PARTIAL", NOTE_DRUG)] },
  "thuoc silymarin sai chi dinh": { rules: [c("DRUG_INDIC_SILYMARIN_NOT_LIVER", "PARTIAL", NOTE_DRUG)] },
  "thuoc tadimax": { rules: [c("DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH", "PARTIAL", NOTE_DRUG)] },
  "thuoc phalintop": { rules: [c("DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc colistin thanh toan trong truong hop chong chi dinh": { rules: [c("DRUG_AGE_COLISTIN_UNDER_2_MONTHS", "PARTIAL", NOTE_HDSD)] },
  "thuoc tioga vd 29 197 18": { rules: [c("DRUG_CONTRA_TIOGA_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc diclophenac": { rules: [c("DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc melanov m so dang ky vn 20575 17 khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc lucentis su dung tan suat cao": { rules: [c("LAB_INTERVAL_RANIBIZUMAB_28D", "PARTIAL", NOTE_HDSD)] },
  "thuoc mycophenolate": { rules: [c("DRUG_INDIC_MYCOPHENOLATE_NOT_TRANSPLANT", "PARTIAL", NOTE_DRUG)] },
  "thanh toan chi phi thuoc tioga vd 29197 18 khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_CONTRA_TIOGA_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc co hoat chat sylimarin ma thuoc 40 751 thuoc silygamma carsil 90mg fynkhepar khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_INDIC_SILYMARIN_NOT_LIVER", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc neutrivit vd 20671 14 va thuoc savi 3b vd 30494 18 khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc caldihasan calcidvn abricotis ma chi phi 40 1033 khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc caldihasan calcidvn abricotis ma chi phi 40 1033 khong dung huong dan tai to huong dan su dung thuoc trong cac truong hop co cchan doan su dung": { rules: [c("DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc neutrivit vd 20671 14 va thuoc savi 3b vd 30494 18 chi dinh su dung khong dung to huong dan su dung ve chong chi dinh": { rules: [c("DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc co hoat chat ursocholic sai chi dinh chi dinh dieu tri soi duong mat": { rules: [c("DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc me trong co cau phau thuat thu thuat": { rules: [c("LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE", "PARTIAL", NOTE_DRUG)] },
  "amlodipin vuotlieu can cu to hdsd duoc thu amlodipin lieu dung toi da la 10mg ngay": { rules: [c("DRUG_DOSE_OVER_LABEL_MAX", "PARTIAL", NOTE_DRUG)] },
  "azithromycin can cu vao to hdsd duoc thu su dung lieu trong 1 dot dieu tri khong qua 1500mg": { rules: [c("DRUG_DOSE_OVER_LABEL_MAX", "PARTIAL", NOTE_DRUG)] },
  "codein ccd hen can cu to hdsd duoc thu thuoc chong chi dinh tren benh nhan hen": { rules: [c("DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "flunaruzin tt20 can cu cot 8 tt20 flunaruzin quy bao hiem y te thanh toan dieu tri du phong con dau nua dau trong truong hop cac bien phap dieu tri khac khong co hie": { rules: [c("DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE", "PARTIAL", NOTE_DRUG)] },
  "gabapentin can cu duoc thu to hdsd gabapentin duoc chi dinh trong dieu tri ho tro trong dong kinh cuc bo dieu tri dau do viem cac day than kinh ngoai bien": { rules: [c("DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG)] },
  "itoprid can cu to hdsd thuoc duoc thu itoprid duoc chi dinh su dung de dieu tri cac trieu chung ve da day ruot gay ra boi viem da day man": { rules: [c("DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS", "PARTIAL", NOTE_DRUG)] },
  "melanov m can cu to hdsd thuoc thuoc chong chi dinh tren bn suy than": { rules: [c("DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "ofloxacin ccd dongkinh can cu to hdsd thuoc duoc thu ofloxacin chong chi dinh tren benh nhan dong kinh": { rules: [c("DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "saxagliptin vuotlieu can cu to hdsd duoc thu saxagliptin lieu dung toi da la 5mg ngay": { rules: [c("DRUG_DOSE_OVER_LABEL_MAX", "PARTIAL", NOTE_DRUG)] },
  "meloxicam can cu to hdsd duoc thu meloxicam lieu dung toi da la 15mg ngay": { rules: [c("DRUG_DOSE_OVER_LABEL_MAX", "PARTIAL", NOTE_DRUG)] },
  "pregabalin can cu duoc thu to hdsd pregabalin duoc chi dinh trong dieu tri ho tro trong dong kinh cuc bo dieu tri dau do viem cac day than kinh ngoai bien dau": { rules: [c("DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG)] },
  "thanh toan thuoc melanov m so dang ky vn 20575 17 chi dinh su dung khong dung to huong dan su dung ve chong chi dinh": { rules: [c("DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc palonosetron": { rules: [c("LAB_INTERVAL_PALONOSETRON_7D", "PARTIAL", NOTE_HDSD)] },
  "thuoc co dieu kien thuoc palonosetron": { rules: [c("LAB_INTERVAL_PALONOSETRON_7D", "PARTIAL", NOTE_HDSD)] },
  "thuoc diacerein sai chi dinh": { rules: [c("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG), c("DRUG_AGE_MAX_DIACEREIN", "PARTIAL", NOTE_DRUG)] },
  "thuoc goldcefo sai chi dinh": { rules: [c("DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc goldcefo sai chi dinh": { rules: [c("DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION", "PARTIAL", NOTE_DRUG)] },
  "thanh toan sai quy dinh cac cap thuoc co tuong tac chong chi dinh": { rules: [c("DRUG_SAFETY_PAIR", "PARTIAL", "QĐ 5948/QĐ-BYT là danh mục tương tác thuốc chống chỉ định theo thực hành lâm sàng, không phải căn cứ thanh toán/xuất toán: quy tắc chỉ cảnh báo cần đối chiếu (REVIEW_REQUIRED), không tính tiền; kiểm theo cặp hoạt chất trong dữ liệu đã nạp và khoảng ngày kê dùng giao nhau.")] },
  "thanh toan thuoc co thong tin chong chi dinh tai bang 3 1 danh muc tuong tac thuoc chong chi dinh trong thuc hanh lam sang tai cac co so kcb ban hanh kem theo qd 5948 qd byt ngay 30 12 2021": { rules: [c("DRUG_SAFETY_PAIR", "PARTIAL", "QĐ 5948/QĐ-BYT là danh mục tương tác thuốc chống chỉ định theo thực hành lâm sàng, không phải căn cứ thanh toán/xuất toán: quy tắc chỉ cảnh báo cần đối chiếu (REVIEW_REQUIRED), không tính tiền; kiểm theo cặp hoạt chất trong dữ liệu đã nạp và khoảng ngày kê dùng giao nhau.")] },
  "ttt q2 2025 can cu quyet dinh 5948 qd byt ve danh muc tuong tac thuoc": { rules: [c("DRUG_SAFETY_PAIR", "PARTIAL", "QĐ 5948/QĐ-BYT là danh mục tương tác thuốc chống chỉ định theo thực hành lâm sàng, không phải căn cứ thanh toán/xuất toán: quy tắc chỉ cảnh báo cần đối chiếu (REVIEW_REQUIRED), không tính tiền; kiểm theo cặp hoạt chất trong dữ liệu đã nạp và khoảng ngày kê dùng giao nhau.")] },
  // Thuốc (17/12/2026, đợt 4): liên kết chuyên đề ↔ quy tắc DRUG_* đã có, khớp theo hoạt chất; tất cả PARTIAL vì căn cứ chưa đối chiếu bản chính.
  "thuoc citicholin tiem cerebrolysin concentrate nhom hoat chat peptid tiem choline alfroscerat tiem panax notoginseng saponins tiem uong": { rules: [c("DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", "Tỷ lệ thanh toán tối đa theo VBHN 15 đã được quy tắc kiểm (PAY_RATIO_CAPS); điều kiện chỉ định khác của chuyên đề kiểm bằng quy tắc khác.")] },
  "thuoc nimodipin dang tiem uong": { rules: [c("DRUG_INDIC_NIMODIPINE_NOT_SAH", "PARTIAL", NOTE_DRUG)] },
  "thuoc rabeprazol": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc vinpocetin": { rules: [c("DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 950: dạng tiêm: điều trị triệu chứng thần kinh của chứng sa sút trí tuệ do nguyên nhân mạch. Quy tắc kiểm theo ICD; chỉ dạng tiêm được xác nhận; điều kiện dạng uống cần đối chiếu riêng.")] },
  "thuoc dam 3 ngan sai chi dinh": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc albumin": { rules: [c("DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS", "PARTIAL", NOTE_DRUG), c("REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc pantoprazol uong sai chi dinh": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc dam 3 ngan": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc alfuzosin sai chi dinh": { rules: [c("DRUG_INDIC_ALFUZOSIN_NOT_BPH", "PARTIAL", NOTE_DRUG)] },
  "thuoc sai ty le thanh toan": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc citicholin tiem thuoc gliatilin choline alfoscerate thuoc cerebrolysin concentrate nhom hoat chat peptid tiem choline alfroscerat tiem panax notoginseng saponins tiem uong": { rules: [c("DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG)] },
  "flunarizine hydrochloride sibelium": { rules: [c("DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 344: dự phòng cơn đau nửa đầu khi các biện pháp điều trị khác không có hiệu quả. Quy tắc kiểm theo ICD; CHƯA kiểm điều kiện \"biện pháp khác không hiệu quả\" (không có trong XML).")] },
  "mecobalamin": { rules: [c("DRUG_INDIC_GALANMER_NOT_B12_ANEMIA", "PARTIAL", NOTE_DRUG)] },
  "alendronat natri cholecalciferol vitamin d3 fosamax plus hop 4 vien 70mg 2800iu": { rules: [c("DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 82/83: Quỹ BHYT thanh toán điều trị loãng xương, chỉ sử dụng tại Bệnh viện Lão khoa TW và khoa cơ xương khớp của bệnh viện hạng đặc biệt, hạng I. Quy tắc kiểm theo ICD; hạng bệnh viện được kiểm bởi REF_DRUG_GRADE_CONDITION (cần khai báo hạng của cơ sở), khoa cơ xương khớp CHƯA kiểm."), c("REF_DRUG_GRADE_CONDITION", "PARTIAL", "VBHN 15 STT 82/83: chỉ Bệnh viện Lão khoa TW và hạng đặc biệt/I (khoa cơ xương khớp); quy tắc kiểm hạng bệnh viện khi cơ sở đã khai báo hạng.")] },
  "tamiflu oseltamivir": { rules: [c("DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA", "PARTIAL", NOTE_DRUG)] },
  "calci 3 methyl 2 oxovalerat calci 4 methyl 2 oxovalerat calci 2 oxo 3 phenylpropionat calci 3 methyl 2 oxobutyrat calci dl 2 hydroxy 4 methylthiobutyrat l lysin acetat l threonin l tryptopha": { rules: [c("DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL", "PARTIAL", NOTE_DRUG)] },
  "nhu dich lipid": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc dam 3 ngan mg tan acid amin glucose lipid": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "erlotinib": { rules: [c("DRUG_INDIC_ERLOTINIB_NOT_NSCLC", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", "Tỷ lệ thanh toán tối đa theo VBHN 15 đã được quy tắc kiểm (PAY_RATIO_CAPS); điều kiện chỉ định khác của chuyên đề kiểm bằng quy tắc khác.")] },
  "trastuzumab": { rules: [c("DRUG_INDIC_TRASTUZUMAB_NOT_HER2_CANCER", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", "Tỷ lệ thanh toán tối đa theo VBHN 15 đã được quy tắc kiểm (PAY_RATIO_CAPS); điều kiện chỉ định khác của chuyên đề kiểm bằng quy tắc khác.")] },
  "albumin albutein human albumin behring": { rules: [c("DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS", "PARTIAL", NOTE_DRUG), c("REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc zoledronic thanh toan sai dk tt 20 2022 tt byt": { rules: [c("DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG)] },
  "human normal immunoglobulin immunoglobulin g": { rules: [c("DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE", "PARTIAL", NOTE_DRUG)] },
  "rituximab": { rules: [c("DRUG_INDIC_RITUXIMAB_NOT_NHL", "PARTIAL", NOTE_DRUG)] },
  "sorafenib": { rules: [c("DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", "Tỷ lệ thanh toán tối đa theo VBHN 15 đã được quy tắc kiểm (PAY_RATIO_CAPS); điều kiện chỉ định khác của chuyên đề kiểm bằng quy tắc khác.")] },
  "thuoc covid thanh toan sai quy dinh": { rules: [c("DRUG_INDIC_APIXABAN_NOT_COVID", "PARTIAL", NOTE_DRUG), c("DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID", "PARTIAL", NOTE_DRUG)] },
  "thuoc rituximab thanh toan sai quy dinh tt20": { rules: [c("DRUG_INDIC_RITUXIMAB_NOT_NHL", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc nimodipin dang tiem uong": { rules: [c("DRUG_INDIC_NIMODIPINE_NOT_SAH", "PARTIAL", NOTE_DRUG)] },
  "thanh toan hoat chat glucosamin thieu chan doan": { rules: [c("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 80: điều trị thoái hóa khớp gối mức độ nhẹ và trung bình. Quy tắc kiểm theo ICD; CHƯA kiểm \"mức độ nhẹ/trung bình\" (không có trong XML).")] },
  "thuoc oxytocin trong co cau de": { rules: [c("UTEROTONIC_WITH_NORMAL_DELIVERY", "PARTIAL", NOTE_DRUG)] },
  "levofloxacin ccd dongkinh can cu to hdsd thuoc duoc thu levofloxacin chong chi dinh tren benh nhan dong kinh": { rules: [c("DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "oseltamivir can cu tt20 quy bao hiem y te thanh toan dieu tri nhiem vi rut cum": { rules: [c("DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA", "PARTIAL", NOTE_DRUG)] },
  "vincepo chi dinh thuoc chua hoat chat vinpocetin 40 580 khong phu hop voi chan doan theo tt 20 byt voi trong dieu chung than kinh cua chung sa sut tri tue": { rules: [c("DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 950: dạng tiêm: điều trị triệu chứng thần kinh của chứng sa sút trí tuệ do nguyên nhân mạch. Quy tắc kiểm theo ICD; chỉ dạng tiêm được xác nhận; điều kiện dạng uống cần đối chiếu riêng.")] },
  "thuoc co dieu kien thuoc piracetam dang tiem": { rules: [c("DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS", "PARTIAL", NOTE_DRUG)] },
  "thuoc galantamin dang uong sai chi dinh ten thuong mai nivalin": { rules: [c("DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien trimetazidin dozidine mr 35mg": { rules: [c("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc oxytocin trong co cau de": { rules: [c("UTEROTONIC_WITH_NORMAL_DELIVERY", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc pantopraz uong sai chi dinh": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc rabeprazol famotidin uong": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien albumin sai chi dinh": { rules: [c("DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS", "PARTIAL", NOTE_DRUG), c("REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "albumin sai chi dinh": { rules: [c("DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS", "PARTIAL", NOTE_DRUG), c("REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "PARTIAL", NOTE_DRUG), c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc alfuzosin sai chi dinh": { rules: [c("DRUG_INDIC_ALFUZOSIN_NOT_BPH", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc dam than dang uong": { rules: [c("DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL", "PARTIAL", NOTE_DRUG)] },
  "thuoc dam than dang uong": { rules: [c("DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc lansoprazol": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc lansoprazol": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc omeprazol": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc omeprazol": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc pantoprazol tiem sai chi dinh": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc pantoprazol tiem sai chi dinh": { rules: [c("DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc sai ty le thanh toan": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc vinpocetin": { rules: [c("DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 950: dạng tiêm: điều trị triệu chứng thần kinh của chứng sa sút trí tuệ do nguyên nhân mạch. Quy tắc kiểm theo ICD; chỉ dạng tiêm được xác nhận; điều kiện dạng uống cần đối chiếu riêng.")] },
  "thuoc co dieu kien thuoc dam 3 ngan sai chi dinh": { rules: [c("DRUG_PAY_RATIO_OVER_CAP", "PARTIAL", NOTE_DRUG)] },
  "thuoc glucosamin": { rules: [c("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 80: điều trị thoái hóa khớp gối mức độ nhẹ và trung bình. Quy tắc kiểm theo ICD; CHƯA kiểm \"mức độ nhẹ/trung bình\" (không có trong XML).")] },
  "thuoc co dieu kien thuoc glucosamin": { rules: [c("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA", "PARTIAL", "Đã đối chiếu VBHN 15/VBHN-BYT (2024) STT 80: điều trị thoái hóa khớp gối mức độ nhẹ và trung bình. Quy tắc kiểm theo ICD; CHƯA kiểm \"mức độ nhẹ/trung bình\" (không có trong XML).")] },
  "thuoc piracetam dang tiem": { rules: [c("DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS", "PARTIAL", NOTE_DRUG)] },
  "thuoc levofloxacin": { rules: [c("DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc levofloxacin": { rules: [c("DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", "PARTIAL", NOTE_DRUG)] },
  "thuoc su dung sai hang benh vien": { rules: [c("REF_DRUG_WRONG_GRADE", "PARTIAL", NOTE_DRUG)] },
  "thuoc co dieu kien thuoc su dung sai hang benh vien": { rules: [c("REF_DRUG_WRONG_GRADE", "PARTIAL", NOTE_DRUG)] },
  "trimetazidin": { rules: [c("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA", "PARTIAL", NOTE_DRUG)] },
  // Tiền giường/tiền khám (17/12/2026, đợt 3): khớp theo tên + điều kiện quy tắc runtime.
  "giuong dieu tri ngoai khoa ap sai gia so voi ngay phau thuat": { rules: [c("BED_SURGICAL_PRICE_BEFORE_SURGERY", "FULL"), c("BED_SURGICAL_PRICE_OVER_10_DAYS", "PARTIAL", "Chỉ cảnh báo từ ngày mổ+11 (bảo thủ); thiếu lịch sử ngày đã hưởng giá ngoại khoa ở cơ sở khác/lần mổ trước (kiểm toán độc lập đợt 01).")] },
  "giuong dieu tri ngoai khoa o benh nhan khong phau thuat": { rules: [c("BED_SURGICAL_PRICE_NO_PROCEDURE", "FULL")] },
  "giuong dieu tri noi tru 4h": { rules: [c("BED_SHORT_STAY", "FULL")] },
  "giuong de nghi thanh toan nhieu hon tong so ngay dt": { rules: [c("BED_STATISTICAL_EXCESS", "FULL")] },
  "giuong bn dieu tri ngoai tru khong can thiet nhap vien phcn yhct cxk da day": { rules: [c("BED_NO_CARE_DAY", "PARTIAL", "Quy tắc kiểm ngày giường không có thuốc/DVKT; chuyên đề chỉ trừ khi chỉ có thuốc uống đơn giản (cần phân loại đường dùng thuốc) và giới hạn ở PHCN/YHCT/CXK/dạ dày (cần khoa).")] },
  // Rà 93 ứng viên còn lại (17/12/2026, đợt 2): xác nhận khớp logic quy tắc ↔ chuyên đề; thuốc theo HDSD giữ PARTIAL vì căn cứ chưa đối chiếu bản chính.
  "TH06": { rules: [c("DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH14": { rules: [c("DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH15": { rules: [c("DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH19": { rules: [c("DRUG_INDIC_GINKGO_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH21": { rules: [c("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0044": { rules: [c("DRUG_CONTRA_CORYOL_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0045": { rules: [c("DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH88": { rules: [c("DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH90": { rules: [c("DRUG_CONTRA_TIOGA_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH97": { rules: [c("DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "XN.CN.0003": { rules: [c("LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY", "FULL")] },
  "XN.CN.0001": { rules: [c("LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE", "FULL")] },
  "TH.SC.0033": { rules: [c("DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0037": { rules: [c("DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc famotidin pantoprazol esomeprazol omeprazol rabeprazol": { rules: [c("DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "tolperison mydocalm": { rules: [c("DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0043": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán."), c("DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0041": { rules: [c("DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0042": { rules: [c("DRUG_CONTRA_IVABRADINE_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "fentanyl durogesic": { rules: [c("DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0047": { rules: [c("DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "glutathion": { rules: [c("DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "calci toan phan": { rules: [c("LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "thanh toan thuoc hoat chat metformin khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "xet nghiem hba1c chi dinh khong dung khoang cach quy dinh cua bo y te": { rules: [c("LAB_INTERVAL_HBA1C_90D", "FULL")] },
  "TH.SC.0050": { rules: [c("DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thanh toan cac thuoc chua hoat chat omeprazol esomeprazol pantoprazol rabeprazol khong dung cac truong hop quy dinh phu luc i thong tu so 20 2022 tt byt": { rules: [c("DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thanh toan thuoc diacerein cho benh nhan tu 65 tuoi tro len hoac khong co thoai hoa khop goi khop hong mac benh gan khong dung huong dan tai cong van so 5543 qld dk ngay 27 3 2015 cua cuc qu": { rules: [c("DRUG_AGE_MAX_DIACEREIN", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán."), c("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thanh toan thuoc ginkgo biloba chi dinh khong dung cac truong hop quy dinh phu luc i thong tu so 20 2022 tt byt": { rules: [c("DRUG_INDIC_GINKGO_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc meglumin natri succinat ten thuong mai reamberin keo dai ngay su dung": { rules: [c("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc l ornithin l aspartat hepa merz vin hepa": { rules: [c("DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thanh toan dvkt rua bang quang dong thoi dat ong sonde bang quang": { rules: [c("DVKT_PAIR_BLADDER_WASH_WITH_CATHETER", "FULL")] },
  "thanh toan thuoc aminoleban khong dung voi to huong dan su dung trong ho so dang ky thuoc da duoc bo y te cap phep": { rules: [c("DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "bilirubin truc tiep bil d": { rules: [c("LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "bilirubin gian tiep bil i": { rules: [c("LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "dvkt chua duoc cap co tham quyen phe duyet": { rules: [c("TECHNIQUE_NOT_APPROVED_FOR_DEPT", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "pro calcitonin procalcitonin 23 0130 1549 crp dinh luong 23 9000 1483 crphs 23 0050 1484": { rules: [c("LAB_CRP_WITH_PROCALCITONIN", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "KT32": { rules: [c("LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY", "FULL")] },
  "xet nghiem chlamydia test nhanh dong thoi voi nhuom soi viem am dao": { rules: [c("LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR", "FULL")] },
  "KT01_4": { rules: [c("LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN", "FULL")] },
  "KT01_16": { rules: [c("DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "TH72": { rules: [c("DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "chi dinh thuoc glucosamin 40 64 khong dung dieu kien thanh toan cua tt20 30 dieu tri thoai hoa khop goi muc do nhe va trung binh": { rules: [c("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "calci ion hoa calci ion calci toan phan dinh luong protein mau": { rules: [c("LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "dvkt chua duoc cap co tham quyen phe duyet thoi gian mau chay duke": { rules: [c("TECHNIQUE_NOT_APPROVED_FOR_DEPT", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "TH62": { rules: [c("DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0003": { rules: [c("DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "XN.SC.0009": { rules: [c("LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE", "PARTIAL", "Khớp một phần nội dung chuyên đề; điều kiện còn lại cần hồ sơ/dữ liệu bổ sung (REVIEW_REQUIRED).")] },
  "TH.SC.0034": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "chi dinh thuoc chua hoat chat gliclazid metformin co sdk vn 14275 11 vn 20575 17 khong dung huong dan cua nha san xuat": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán."), c("DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "chi dinh thuoc chua hoat chat glimepirid metformin co sdk vd 12002 10 vn 20807 17 khong dung huong dan cua nha san xuat": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "chi dinh thuoc chua hoat chat metformin co sdk vd 27507 17 vd 27526 17 khong dung huong dan cua nha san xuat": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "dapa empa can cu vao to hdsd rename duoc thu dapagliflozin va empagliflozin duoc chi dinh trong dieu tri dtd tuyp 2 suy than suy tim": { rules: [c("DRUG_INDIC_SGLT2_NOT_DM_CKD_HF", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "etirocoxib ccd can cu duoc thu to hdsd thuoc etoricoxib chong chi dinh tren benh nhan thieu mau cuc bo": { rules: [c("DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "glucosamin can cu cot 8 tt20 glucosamin quy bao hiem y te thanh toan dieu tri thoai hoa khop goi muc do nhe va trung binh": { rules: [c("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "metformin qualieu can cu vao to hdsd thuoc duoc thu qg 2022 lieu toi da toi voi metformin dang bao che dac biet nhu giai phong keo dai la 2g ngay neu tiep tuc kh": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "permixon can cu to hdsd thuoc thuoc chi dinh tren benh nhan u lanh tuyen tien liet": { rules: [c("DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "silymarin can cu to hdsd thuoc silymarin giup ho tro dieu tri benh viem gan man tinh xo gan va ton thuong gan do nhiem doc": { rules: [c("DRUG_INDIC_SILYMARIN_NOT_LIVER", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "tadimax can cu to hdsd thuoc thuoc chi dinh tren benh nhan u lanh tuyen tien liet hoac u xo tu cung": { rules: [c("DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc l ornithin l aspartat": { rules: [c("DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0012": { rules: [c("DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien mezapizin 10 flunarizin": { rules: [c("DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0011": { rules: [c("DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "dvkt thuc hien 02 lan cung thoi gian tren 1 bn rua bang quang dat sonde kham nhi 2 lan": { rules: [c("DVKT_PAIR_BLADDER_WASH_WITH_CATHETER", "FULL")] },
  "KT01_3": { rules: [c("DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST", "FULL")] },
  "KT01_7": { rules: [c("DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR", "FULL")] },
  "thanh toan phau thuat ngoai khoa cac loai khong thanh toan them dat sonde bang quang": { rules: [c("DVKT_CATHETER_IN_SURGERY", "FULL")] },
  "TH01": { rules: [c("DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc amoxicilin sulbactam dang tiem": { rules: [c("DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "XN.KC.0001": { rules: [c("LAB_INTERVAL_HBA1C_90D", "FULL")] },
  "thuoc co dieu kien thuoc acid thioctic meglumin thioctat": { rules: [c("DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0019": { rules: [c("DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0008": { rules: [c("DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc ampicilin sulbactam sai chi dinh": { rules: [c("DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0027": { rules: [c("DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc ginkgo biloba": { rules: [c("DRUG_INDIC_GINKGO_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0002": { rules: [c("DRUG_INDIC_GINKGO_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc glutathion sai chi dinh": { rules: [c("DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0029": { rules: [c("DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc tacrolimus sai chi dinh": { rules: [c("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0026": { rules: [c("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc ursodeoxycholic acid": { rules: [c("DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "TH.SC.0022": { rules: [c("DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc immune globulin": { rules: [c("DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "thuoc co dieu kien thuoc metformin": { rules: [c("DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "PARTIAL", "Quy tắc đúng hoạt chất/chỉ định của chuyên đề; căn cứ là hướng dẫn sử dụng/TT 20/2022 chưa đối chiếu điều khoản bản chính (REVIEW_REQUIRED), chưa là căn cứ xuất toán.")] },
  "PT.CN.0014": { rules: [c("DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY", "FULL")] },
  "PT.CN.0002": { rules: [c("DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ", "FULL")] },
  "PT.CN.0010": { rules: [c("DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR", "FULL")] },
  "PT.CN.0013": { rules: [c("DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST", "FULL")] },
  "PT.CN.0001": { rules: [c("DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM", "FULL")] },
  "DV.CN.0009": { rules: [c("DVKT_CATHETER_IN_SURGERY", "FULL")] },
  "KT189_2": { rules: [c("DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG", "FULL")] },
  "thanh toan dich vu thuc hien lap trinh may tao nhip khong thanh toan them dich vu dien tim": { rules: [c("DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG", "FULL")] },
  "sieu am doppler tim": { rules: [c("DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO", "FULL")] },
  "dien nao do video": { rules: [c("LAB_NEED_VIDEO_EEG_NO_EPILEPSY", "PARTIAL", "Quy tắc kiểm ICD động kinh; chỉ định theo kết quả điện não đồ thường cần hồ sơ.")] },
  "loc mau hap phu bang qua loc resin": { rules: [c("LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING", "PARTIAL", "Quy tắc kiểm ICD ngộ độc; danh sách chất gây ngộ độc cần hồ sơ.")] },
  "tham do huyet dong theo phuong phap picco": { rules: [c("LAB_NEED_PICCO_NO_SHOCK", "PARTIAL", "Quy tắc kiểm ICD sốc; \"không đáp ứng truyền dịch\" cần hồ sơ.")] },
  "XN.SC.0012": { rules: [c("LAB_NEED_COOMBS_NO_HEMOLYSIS", "PARTIAL", "Quy tắc kiểm ICD tan máu.")] },
  "thanh toan dong thoi bom streptokinase va choc do mang phoi cong van 4262 bhxh csyt khong thanh toan dong thoi bom streptokinase vao khoang mang phoi va choc do mang phoi choc thao dich mang": { rules: [c("DVKT_PAIR_STREPTOKINASE_WITH_PLEURAL_TAP", "PARTIAL", "Căn cứ là CV 4262/BHXH-CSYT (2016) chưa có bản ký, chưa xác minh còn hiệu lực — chỉ REVIEW_REQUIRED, không làm căn cứ xuất toán.")] },
  "KT189_6": { rules: [c("DVKT_PAIR_KERATOMETRY_WITH_IOL_POWER_MEASUREMENT", "FULL")] },
  "KT189_9": { rules: [c("DVKT_PAIR_HYSTERECTOMY_WITH_ADNEXECTOMY", "FULL")] },
  "KT189_7": { rules: [c("DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER", "FULL")] },
  "KT193": { rules: [c("DVKT_OBSTETRIC_MONITOR_REPEAT", "PARTIAL", "Quy tắc bắt monitoring > 1 lần/ngày; điều kiện \"đủ chỉ số/thời gian theo TT\" cần hồ sơ.")] },
};

// ── Họ nghiệp vụ: nhóm chuyên đề / tiền tố mã → tiền tố RULE_META.topic cho phép ──
const GROUP_FAMILY: Record<string, string[]> = {
  "thuoc": ["TH_"], "xet nghiem": ["XN_"], "xet nghiem benh mt": ["XN_"], "cdha": ["CD_"], "cdha de an benh man tinh": ["CD_"], "tham do chuc nang": ["CD_"],
  "dvkt": ["DV_", "PT_", "CD_"], "dvkt co dieu kien": ["DV_", "PT_", "CD_"], "dvkt cung tac dung": ["DV_"], "pttt": ["PT_", "DV_"], "pt tt": ["PT_", "DV_"], "phcn": ["DV_"],
  "tien giuong": ["TG_"], "giuong": ["TG_"], "tien kham": ["TK_"], "cong kham": ["TK_"], "loai kcb": ["TK_", "DL_"], "vtyt": ["VT_"], "du lieu": ["DL_"],
};
const CODE_FAMILY: Record<string, string[]> = { TH: ["TH_"], XN: ["XN_"], CD: ["CD_"], DV: ["DV_", "PT_"], PT: ["PT_", "DV_"], TG: ["TG_"], TK: ["TK_"], TQ: ["TK_"], VT: ["VT_"], DL: ["DL_"] };
const norm = (s: string) => normHeader(s).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export function topicFamily(t: Pick<LinkTopic, "group_name" | "code">): string[] | null {
  const g = t.group_name ? GROUP_FAMILY[norm(t.group_name)] : undefined;
  if (g) return g;
  const m = t.code?.match(/^([A-Z]{2})\./);
  return m ? CODE_FAMILY[m[1]] ?? null : null;
}

const STOP = new Set(("dang uong tiem khang the ung thu dung xet nghiem dinh luong thuoc khi khong voi cua trong nguoi benh chi dinh ngoai chong truong hop dich vu ky thuat thanh toan quy sai thua tinh nhieu cung ngay mot cac duoc nhung nhan cho tren duoi sau truoc hoac theo can doi chieu dieu kien gia tien ket qua xet nghiem co dung phai nam tai cua tung moi hon bat huu ly dat phu hop " +
  "giam tru dua danh sach can cu thong tu quyet vuot muc so luong ghi nhan lan thuc hien cho dieu tri nhom loai chung mot cua nguoi benh").split(" "));
/** Loại sai sót của chuyên đề: ưu tiên loại trong mã (XX.<loại>.NNNN), nếu không thì suy từ tên; null nếu không xác định. */
export function topicErrorType(t: Pick<LinkTopic, "code" | "name" | "audit_rule">): string | null {
  const m = t.code?.match(/^[A-Z]{2}\.([A-Z]{2})\./);
  if (m) return m[1];
  const n = norm(`${t.name} ${t.audit_rule ?? ""}`);
  if (/(sai|chong) chi dinh/.test(n)) return "SC";
  if (/khoang cach|tan suat/.test(n)) return "KC";
  return null;
}
const tokens = (s: string) => [...new Set(norm(s).split(" ").filter((w) => w.length >= 4 && !STOP.has(w)))];

const DUP_PREFIX = /^(thuoc co dieu kien|dvkt co dieu kien|thuoc|dvkt)\s*:?\s*/;
/** Khóa so trùng nội dung: tên chuẩn hóa (bỏ tiền tố nhóm, dấu, dấu câu). */
export const topicContentKey = (name: string) => { let k = norm(name); for (let i = 0; i < 3; i++) k = k.replace(DUP_PREFIX, "").trim(); return k; };

export function linkTopics(topics: LinkTopic[], rules: LinkRule[], opts: { maxCandidates?: number } = {}): LinkedTopic[] {
  const maxC = opts.maxCandidates ?? 3;
  const byCode = new Map(rules.map((r) => [r.code, r]));
  const rtok = rules.map((r) => ({ r, toks: tokens(r.label) }));
  const df = new Map<string, number>();
  for (const x of rtok) for (const w of x.toks) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = (w: string) => 1 / (df.get(w) ?? 1);

  // Cụm trùng nội dung: cùng mã chuyên đề, hoặc cùng khóa tên.
  const clusterOf = new Map<string, string>();
  const keyCount = new Map<string, number>();
  const keyFor = (t: LinkTopic) => (t.code ? `code:${t.code}` : `name:${topicContentKey(t.name)}`);
  const nameKeyFor = (t: LinkTopic) => `name:${topicContentKey(t.name)}`;
  for (const t of topics) { for (const k of new Set([keyFor(t), nameKeyFor(t)])) keyCount.set(k, (keyCount.get(k) ?? 0) + 1); }
  for (const t of topics) {
    const k = [keyFor(t), nameKeyFor(t)].find((x) => (keyCount.get(x) ?? 0) > 1);
    if (k) clusterOf.set(t.topic_key, k);
  }

  return topics.map((t) => {
    const links: TopicRuleLink[] = [];
    const cur = (t.code ? CURATED_LINKS[t.code] : undefined) ?? CURATED_LINKS_CONFIRMED[t.code ?? ""] ?? CURATED_LINKS_CONFIRMED[t.topic_key] ?? CURATED_LINKS_BY_KEY[t.topic_key];
    const rejected = new Set([...(REJECTED_CANDIDATES[t.code ?? ""]?.rules ?? []), ...(REJECTED_CANDIDATES[t.topic_key]?.rules ?? [])]);
    if (cur) for (const x of cur.rules) if (byCode.has(x.code)) links.push({ rule_code: x.code, strength: "CURATED", coverage: x.coverage, note: x.note });
    if (!links.length) {
      const fam = topicFamily(t);
      const tt = tokens(t.name);
      const ttype = topicErrorType(t);
      const scored: { code: string; score: number }[] = [];
      if (tt.length) for (const { r, toks } of rtok) {
        if (!toks.length) continue;
        if (rejected.has(r.code)) continue;
        if (fam && !fam.some((p) => (r.topic ?? "").startsWith(p))) continue;
        const rt = (r.topic ?? "").split("_")[1] ?? null;
        if (ttype && rt && ttype !== rt) continue; // khác loại sai sót (vd chuyên đề SC vs quy tắc KC) → không ứng viên
        const shared = toks.filter((w) => tt.includes(w));
        // Một từ chung lẻ (vd "trinh" trong "quy trình" ↔ "lập trình") không đủ làm ứng viên: cần ≥2 từ chung khi nhãn quy tắc có ≥2 từ đặc trưng.
        if (shared.length < Math.min(2, toks.length)) continue;
        const score = shared.reduce((a, w) => a + idf(w), 0) / toks.reduce((a, w) => a + idf(w), 0);
        const strong = shared.some((w) => w.length >= 5 && (df.get(w) ?? 0) <= 4);
        if (strong && score >= 0.6) scored.push({ code: r.code, score });
      }
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0]?.score ?? 0;
      for (const s of scored.filter((x) => x.score >= best * 0.8).slice(0, maxC)) links.push({ rule_code: s.code, strength: "CANDIDATE", score: Math.round(s.score * 100) / 100 });
    }
    const hasBasis = !!(t.legal_basis?.trim() || t.audit_rule?.trim() || t.payment_basis?.trim());
    let status: TopicLinkStatus;
    if (links.some((l) => l.strength === "CURATED")) status = links.some((l) => l.coverage === "PARTIAL") && !links.some((l) => l.coverage === "FULL") ? "PARTIAL" : "COVERED";
    else if (/co dieu kien/.test(norm(t.group_name ?? "")) && !(t.cost_codes?.length)) status = "NEEDS_DATA"; // chuyên đề có điều kiện nhưng chưa nạp danh sách mã điều kiện → chưa thi hành được
    else if (links.length) status = "CANDIDATE";
    else status = hasBasis ? "NO_RULE" : "MISSING_BASIS";
    return { topic_key: t.topic_key, code: t.code, status, links, duplicate_cluster: clusterOf.get(t.topic_key) ?? null };
  });
}

/** Chỉ mục ngược: mã quy tắc → khóa các chuyên đề liên kết (kèm mức liên kết). */
export function reverseIndex(linked: LinkedTopic[]): Record<string, { topic_key: string; strength: LinkStrength }[]> {
  const out: Record<string, { topic_key: string; strength: LinkStrength }[]> = {};
  for (const t of linked) for (const l of t.links) (out[l.rule_code] ??= []).push({ topic_key: t.topic_key, strength: l.strength });
  return out;
}

export function summarize(linked: LinkedTopic[]) {
  const by: Record<TopicLinkStatus, number> = { COVERED: 0, PARTIAL: 0, CANDIDATE: 0, NEEDS_DATA: 0, NO_RULE: 0, MISSING_BASIS: 0 };
  for (const t of linked) by[t.status]++;
  const clusters = new Map<string, number>();
  for (const t of linked) if (t.duplicate_cluster) clusters.set(t.duplicate_cluster, (clusters.get(t.duplicate_cluster) ?? 0) + 1);
  return { total: linked.length, by_status: by, duplicate_clusters: clusters.size, duplicate_topics: [...clusters.values()].reduce((a, b) => a + b, 0) };
}
