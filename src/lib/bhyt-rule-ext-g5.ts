import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G5 (căn cứ pháp lý, đối chiếu logic, số hiệu sửa logic). CHỈ nhóm này được sửa file này.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json). Giá trị ghi đè bảng nền cùng khóa.
 */
const D = "2026-12-17";
const LUAT_KBCB = "Luật Khám bệnh, chữa bệnh 15/2023/QH15 (văn bản hợp nhất 26/VBHN-VPQH, đăng 03/2026) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/26-vbhn-vpqh.pdf";
const QD3556 = "QĐ 3556/QĐ-BYT ngày 18/11/2026 (sửa QĐ 3176, 4750, 130) – bảng chuẩn dữ liệu đầu ra";
const QD3556_NOTE = "Nội dung diễn giải trường đọc từ file bảng chuẩn của dự án (xlsx); số/ngày ký ở đầu bảng để trống (\"/QĐ-BYT ngày / /2026\"), ngày 18/11/2026 chỉ thấy trên bản xem trước luatvietnam.vn (nguồn thứ cấp) — chưa đối chiếu được với bản ký chính thức.";
const CV_1715_3231 = "CV 1715/BHXH-CSYT ngày 25/7/2025, CV 3231/BYT-KCB ngày 27/5/2025, CV 3293/BYT-BH ngày 30/5/2025 (bản gốc trong thư mục Drive BHYT)";
const TT25_2026 = "TT 25/2026/TT-BYT ngày 30/6/2026 sửa đổi TT 01/2013, TT 32/2023, TT 23/2024, TT 42/2025 (bản gốc trong thư mục Drive BHYT)";
const TT24_2026 = "TT 24/2026/TT-BYT ngày 30/6/2026 (Bộ Y tế) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/24-byt.signed.pdf";

const HD2026 = "Hỏi đáp nghiệp vụ BHYT năm 2026 của BHXH Việt Nam (tài liệu nghiệp vụ, không phải văn bản quy phạm)";
const TT39_4D = "TT 39/2024/TT-BYT (khoản 4 Điều 1 sửa TT 35/2016/TT-BYT, Điều 4đ)";
const LUAT_BHYT = "Luật BHYT, văn bản hợp nhất 40/VBHN-VPQH";

export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  REF_STAFF_LICENSE_EXPIRED: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: LUAT_KBCB, clause: "Điều 19 khoản 1 điểm a (phải có giấy phép hành nghề đang còn hiệu lực); Điều 27 khoản 2 (giấy phép hành nghề có thời hạn 05 năm); Điều 32 (gia hạn khi hết hạn); Điều 121 khoản 1 (chứng chỉ hành nghề cấp trước 01/01/2024 chuyển đổi sang giấy phép theo lộ trình của Chính phủ, gia hạn định kỳ 05 năm kể từ ngày chuyển đổi); Điều 19 khoản 2 và Điều 7 khoản 4 (ngoại lệ: người đang thực hành/chờ cấp phép dưới giám sát, cấp cứu, huy động thiên tai/dịch)", effective_from: "2024-01-01", note: "Chỉ xác nhận điều kiện hành nghề. Hệ quả giảm trừ chi phí BHYT, lộ trình chuyển đổi chứng chỉ cũ (NĐ 96/2023/NĐ-CP) chưa đọc bản gốc; hạn chứng chỉ/giấy phép lấy từ danh mục nhân sự do cơ sở nạp, không tự kiểm được chứng chỉ cũ không ghi hạn." },
  ],
  REF_STAFF_OTHER_SITE: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: LUAT_KBCB, clause: "Điều 36 khoản 1 (được đăng ký hành nghề tại nhiều cơ sở nhưng không được trùng thời gian khám bệnh, chữa bệnh giữa các cơ sở); khoản 3 (trường hợp không phải đăng ký hành nghề); Điều 37 khoản 3–4 (nội dung đăng ký: địa điểm, thời gian hành nghề)", effective_from: "2024-01-01", note: "Quy tắc chỉ là cảnh báo đối chiếu: đăng ký ở cơ sở khác KHÔNG phải vi phạm; chỉ trùng thời gian thực tế mới vi phạm, mà dữ liệu hiện có không có lịch thực tế tại cơ sở khác." },
  ],
  REF_STAFF_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: LUAT_KBCB, clause: "Điều 7 khoản 4 (cấm khám bệnh, chữa bệnh không đúng phạm vi hành nghề hoặc phạm vi hoạt động được phép, trừ cấp cứu hoặc huy động/điều động khi thiên tai, thảm họa, dịch nhóm A, tình trạng khẩn cấp); Điều 26 khoản 3 (Bộ trưởng Bộ Y tế quy định phạm vi hành nghề từng chức danh); Điều 39 khoản 1 (quyền hành nghề đúng phạm vi hành nghề)", effective_from: "2024-01-01", note: "Quy tắc chỉ cảnh báo đối chiếu, không tính tiền." },
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: CV_1715_3231, clause: "CV 1715/BHXH-CSYT mục 1a (người chịu trách nhiệm chuyên môn được phân công thực hiện kỹ thuật trong danh mục của Bộ Y tế theo khoản 3 Điều 10 NĐ 96/2023; giấy chứng nhận đào tạo liên tục CME không là căn cứ; chứng nhận đào tạo phải ghi rõ kỹ thuật); CV 3231/BYT-KCB mục 1.1 (văn bản phân công có thể gồm mọi kỹ thuật) và mục 1.4 (chỉ định cận lâm sàng không giới hạn theo phạm vi)", effective_from: "2025-05-27", note: "Đọc bản gốc trong Drive BHYT 31/12/2026. Chỉ định cận lâm sàng không bị nêu vì phạm vi (CV 3231 mục 1.4). NĐ 96/2023 khoản 3 Điều 10 dẫn qua CV 1715, chưa đọc riêng bản gốc NĐ." },
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT25_2026, clause: "Điều 2 khoản 1 (sửa ghi chú Phụ lục XII TT 32/2023): kỹ thuật dấu \"*\" của điều dưỡng — từ 01/7/2026 đến 31/12/2029 người chịu trách nhiệm chuyên môn quyết định bằng văn bản việc cho phép thực hiện, thời hạn tối đa đến 31/12/2029; từ 01/01/2030 phải có văn bằng chuyên khoa hoặc điều dưỡng đại học được đào tạo bổ sung", effective_from: "2026-07-01", note: "Đọc bản gốc trong Drive BHYT 31/12/2026 (Điều 6 khoản 2: Điều 2, Điều 3 có hiệu lực từ 01/7/2026)." },
  ],
  REF_STAFF_NOT_BHYT_REGISTERED: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 19 khoản 1 điểm b (phải đăng ký hành nghề, trừ khoản 3 Điều 36); Điều 36–38 (nguyên tắc, nội dung, trách nhiệm đăng ký hành nghề)", effective_from: "2024-01-01", note: "Luật chỉ quy định ĐĂNG KÝ HÀNH NGHỀ tại cơ sở. 'Danh sách nhân sự đăng ký KCB BHYT' của cơ quan BHXH là danh sách khác, chưa có văn bản gốc nào được đọc nêu nghĩa vụ này hay hệ quả thanh toán → chỉ đối chiếu, không xuất toán." },
  ],
  REF_STAFF_REG_DEPT_MISMATCH: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 36 khoản 2 (đăng ký làm việc một hoặc nhiều vị trí chuyên môn trong cùng cơ sở); Điều 37 khoản 2–4 (nội dung đăng ký: chức danh, vị trí, địa điểm, thời gian)", effective_from: "2024-01-01", note: "Luật không quy định đăng ký theo từng khoa BHYT; ràng buộc khoa là của danh sách đăng ký KCB BHYT (văn bản BHXH chưa đọc). Luân chuyển/trực/hội chẩn có thể hợp lệ." },

    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 76", effective_from: "2026-01-01", note: "Nội dung BHXH giám định tự động gồm có tên trong Mẫu 02/DM, thời gian hành nghề, phạm vi hành nghề, thời gian thực hiện; không kiểm khoa đăng ký. Chỉ cảnh báo, không tính tiền." },  ],
  REF_STAFF_REG_TIME_OUTSIDE: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 36 khoản 1 (không trùng thời gian giữa các cơ sở); Điều 37 khoản 4 (thời gian hành nghề là nội dung đăng ký)", effective_from: "2024-01-01", note: "Khung giờ/ngày đăng ký KCB BHYT theo khoa là dữ liệu của danh sách đăng ký (văn bản BHXH chưa đọc); thực hiện ngoài khung giờ không tự là vi phạm (trực, tăng cường, cấp cứu)." },

    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 76 mục 2, Câu 77, Câu 78", effective_from: "2026-01-01", note: "Ngoài thời gian đăng ký bị từ chối, trừ cấp cứu (khoản 3 Điều 36 Luật KCB). Câu 77: bắt đầu trong giờ đã đăng ký mà kết thúc sau giờ thì không từ chối; QARICA chỉ xét giờ bắt đầu (NGAY_TH_YL). Câu 78: giờ trực không phải khai ở Mẫu 02/DM và không bị từ chối." },  ],
  EQUIP_INSPECTION_DEADLINE_2026: [
    { kind: "LAW", verification: "PARTIAL", source: TT24_2026, clause: "Điều 3 (sửa Điều 8 TT 05/2022/TT-BYT): thiết bị tại khoản 1–6 Điều 5 TT 05/2022 mua sắm sau 30/6/2027 phải kiểm định an toàn và tính năng kỹ thuật theo quy trình; mua sắm trước 01/7/2027 phải hoàn thành kiểm định trước 01/01/2028. Điều 4: hiệu lực 01/7/2026, TT 59/2025/TT-BYT hết hiệu lực từ ngày này", effective_from: "2026-07-01", note: "Mốc cũ 31/12/2026 (TT 59/2025) đã bị thay. Chưa đọc Điều 5 TT 05/2022/TT-BYT (nhóm thiết bị phải kiểm định) nên không xác định được thiết bị nào thuộc phạm vi; dữ liệu cũng không có ngày mua sắm. Quy tắc chỉ nhắc bổ sung thông tin hạn kiểm định." },

    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 42", effective_from: "2026-01-01", note: "Thiếu hạn kiểm định trong danh mục chưa chứng minh máy quá hạn; BHXH trả lại Mẫu 06/DM để sửa. Chỉ cảnh báo, không tính tiền." },  ],
  DQ_INVALID_GENDER: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: "QĐ 130/QĐ-BYT ngày 18/01/2023 (chuẩn dữ liệu đầu ra; diễn giải GIOI_TINH nguồn '130' trong bảng chuẩn của dự án, không bị 3556 sửa)", clause: "Bảng 1, GIOI_TINH: Số, tối đa 1 — 1: Nam; 2: Nữ; 3: Chưa xác định", effective_from: "2023-01-18", note: "Căn cứ đúng là QĐ 130 (không phải QĐ 3556 như bảng nền ghi). " + QD3556_NOTE },
  ],
  XML_FIELD_TOO_LONG: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1: MA_BENH_CHINH (chuỗi, tối đa 7); MA_BENH_KT (tối đa 100); MA_LOAI_KCB (tối đa 10, tăng từ 3556)", effective_from: "2026-11-18", note: QD3556_NOTE + " Quy tắc mới kiểm 3 trường này; các trường khác chưa kiểm độ dài." },
  ],
  XML_ICD_OTHER_OVERLAP: [
    { kind: "DATA_STANDARD", verification: "PARTIAL", source: QD3556, clause: "Bảng 1, MA_BENH_KHAC: mã chẩn đoán nghi ngờ/theo dõi/phân biệt đã loại trừ khi ra viện; MA_BENH_KT: không ghi các chẩn đoán nghi ngờ đã loại trừ", effective_from: "2026-11-18", note: "Chuẩn không nêu tường minh 'MA_BENH_KHAC không được trùng mã chính/kèm theo'; đây là suy luận từ hai định nghĩa loại trừ nhau → chỉ cảnh báo đối chiếu. " + QD3556_NOTE },
  ],
  XML_TOTAL_DRUG_VTYT_NOT_NULL: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1: T_THUOC, T_VTYT — bổ sung diễn giải 'Để giá trị null' (bộ quy tắc v2.1 ghi STT 46, 47)", effective_from: "2026-11-18", note: QD3556_NOTE },
  ],
  XML_OUTPATIENT_TO_INPATIENT_RATE: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1 STT 58, MA_LOAI_KCB (đối chiếu file QĐ 3556 trong Drive 31/12/2026): một lần KBCB có nhiều loại hình (khám ngoại trú sau đó nhập viện nội trú theo yêu cầu chuyên môn…) thì ghi đầy đủ các mã, phân cách bằng dấu chấm phẩy", effective_from: "2026-11-18", note: QD3556_NOTE },
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 2 STT 27 và Bảng 3 STT 22, MUC_HUONG theo từng chi phí: MUC_HUONG = MUC_HUONG_BH/100 × MUC_HUONG_THE/100; MUC_HUONG_BH tham chiếu cột MUC_HUONG Phụ lục 1 QĐ 3276/QĐ-BYT ngày 17/10/2025 (vd. tự đi nội trú cơ sở chuyên sâu từng là tuyến trung ương = 40, tự đi ngoại trú cơ sở chuyên sâu từng là tuyến tỉnh = 50)", effective_from: "2026-11-18", note: "Đối chiếu file QĐ 3556 trong Drive 31/12/2026. Bảng 1 STT 58 mà đặc tả v2.1 dẫn là MA_LOAI_KCB (dòng trên), không phải ngưỡng mức hưởng; ngưỡng ≤ 50% khi chuyển ngoại trú sang nội trú vẫn lấy theo đặc tả, QĐ 3556 không nêu ngưỡng này." },
  ],
  XML_HUYEN_NOT_NULL: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1 (và các bảng khác có trường): MAHUYEN_CU_TRU — 'Để giá trị null'", effective_from: "2026-11-18", note: QD3556_NOTE },
  ],
  XML_COPAY_OVER_6TLCS: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, T_BNCCT_LK (cùng chi trả lũy kế trong năm tài chính do cổng BHXH cung cấp); T_BNCCT và T_BHTT: nếu lũy kế > 6 tháng lương cơ sở VÀ tham gia BHYT liên tục từ đủ 5 năm thì T_BNCCT = 6 TLCS − T_BNCCT_LK, phần còn lại cộng vào T_BHTT", effective_from: "2026-11-18", note: "Điều kiện 'tham gia BHYT liên tục đủ 5 năm' không có trong dữ liệu → chỉ cảnh báo đối chiếu (mức TRUNG BÌNH), không gắn tiền: 'phần dư' là phần quỹ trả thêm cho người bệnh, không phải số xuất toán (số tiền vẫn ghi trong mô tả). Lương cơ sở là tham số nhập khi rà soát. " + QD3556_NOTE },
  ],
  DVKT_TRANSFER_CLS_CODE_FORMAT: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 3, MA_DICH_VU (Lưu ý): nhận chuyển giao kỹ thuật theo Điều 45 NĐ 188/2025/NĐ-CP mã hoá XX.YYYY.ZZZZ.C.WWWWW, WWWWW là mã cơ sở KBCB thực hiện chuyển giao", effective_from: "2026-11-18", note: QD3556_NOTE },
    { kind: "BUSINESS", verification: "PARTIAL", source: "Bộ quy tắc QARICA v2.1 (kỳ 2027)", clause: "Hậu tố .K.WWWWW cho chuyển gửi cận lâm sàng: theo đặc tả (dẫn QĐ 130, NĐ 188/2025 Điều 44, CV 261014); chưa đọc văn bản gốc phần này", effective_from: "2026-11-18", note: "Hậu tố .K. (chuyển gửi cận lâm sàng) chỉ có trong đặc tả v2.1; chưa đọc được văn bản gốc quy định định dạng này." },
  ],
  XML_TRANSFER_OUT_MISMATCH: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1: MA_LOAI_RV — mã 2 chuyển tuyến/chuyển cơ sở KBCB theo yêu cầu chuyên môn, mã 5 theo yêu cầu người bệnh; MA_NOI_DEN — mã cơ sở nơi chuyển người bệnh đến, để trống nếu không chuyển", effective_from: "2026-11-18", note: QD3556_NOTE },
  ],
  XML_TRANSFER_IN_INCOMPLETE: [
    { kind: "DATA_STANDARD", verification: "PARTIAL", source: QD3556, clause: "Bảng 1: MA_NOI_DI (ghi khi chuyển tuyến, hoặc khám lại theo giấy hẹn khoản 6 Điều 6 TT 30/2020, hoặc lĩnh thuốc tại TYT xã); GIAY_CHUYEN_TUYEN (số phiếu chuyển hoặc số phiếu hẹn khám lại)", effective_from: "2026-11-18", note: "Mã MA_DOITUONG_KCB '1.3' (chuyển đến) lấy từ QĐ 3276/QĐ-BYT chưa đọc bản gốc trong đợt này; hai trường có thể hợp lệ ở trường hợp khác 1.3 nên nhánh 'có phiếu nhưng không phải 1.3' chỉ là đối chiếu. " + QD3556_NOTE },
  ],
  REF_EQUIP_OVER_CAPACITY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT39_4D, clause: "Điều 4đ khoản 6 (số ca tối đa theo quý = định mức/8 × giờ làm việc × ngày làm việc trong quý × số máy × 120%; phần vượt thanh toán theo giá không gồm tiền lương: siêu âm 55%, X-quang thường/số hóa 85%, CT đến 32 dãy 95%, MRI 97%); khoản 7 (chỉ áp giữa BHXH và cơ sở)", effective_from: "2025-01-01", note: "Tiền rủi ro = số lượt vượt × đơn giá × phần bị bỏ (45%/15%/5%/3%). Ngưỡng ngày là cấu hình máy của cơ sở; văn bản tính theo quý nên số ca vượt ngày chỉ là ước tính. Hỏi đáp nghiệp vụ BHYT 2026 Câu 67 trích cùng nội dung." },
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 67", effective_from: "2026-01-01", note: "Trích khoản 6 Điều 4đ TT 35/2016 sửa bởi TT 39/2024." },
  ],
  REF_EQUIP_NO_DEVICE: [
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 42, 43", effective_from: "2026-01-01", note: "BHXH đối chiếu mã máy với Mẫu 06/DM; thiết bị khai sai thì trả lại danh mục để sửa. NĐ 188/2025 Điều 26, 34, 35 không có khoản từ chối thanh toán vì thiếu mã máy. Chỉ cảnh báo, không tính tiền." },
  ],
  REF_EQUIP_UNKNOWN_DEVICE: [
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 42, 43", effective_from: "2026-01-01", note: "BHXH đối chiếu mã máy với Mẫu 06/DM; sai thì trả lại danh mục để sửa (xử lý ở bảng kê theo TT 12/2026 Điều 8 khoản 5, chưa đọc). Chỉ cảnh báo, không tính tiền." },
  ],
  REF_EQUIP_INSPECTION_EXPIRED: [
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 42", effective_from: "2026-01-01", note: "Thiết bị chưa kiểm định hoặc hết hạn kiểm định thì BHXH trả lại Mẫu 06/DM để cơ sở sửa; không nêu từ chối toàn bộ chi phí dòng. Chỉ cảnh báo, không tính tiền." },
  ],
  REF_STAFF_UNKNOWN: [
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 76 mục 1", effective_from: "2026-01-01", note: "BHXH đối chiếu người chỉ định, người thực hiện với Danh mục nhân lực KCB BHYT Mẫu 02/DM trên hệ thống. QARICA so với danh mục nội bộ đã nạp, thiếu bản ghi nội bộ chưa có nghĩa là thiếu trong Mẫu 02/DM. Chỉ cảnh báo, không tính tiền." },
  ],
  ICD_Z_PAID_BY_BHYT: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: LUAT_BHYT, clause: "Điều 23 khoản 3: quỹ không thanh toán khám sức khỏe; từ 01/7/2026 sửa thành \"Khám sức khỏe, trừ khám sức khỏe định kỳ và khám sàng lọc\" (điểm d khoản 1 Điều 44 Luật Phòng bệnh 114/2025/QH15)", effective_from: "2026-07-01", note: "Từ ngày dịch vụ 01/7/2026: Z00, Z11–Z13 chỉ cảnh báo, không tính tiền; Z02 (khám vì lý do hành chính) và hồ sơ trước 01/7/2026 vẫn tính tiền dòng đầu tiên." },
  ],
  ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: [
    { kind: "GUIDANCE", verification: "ORIGINAL_READ", source: HD2026, clause: "Câu 76 mục 4", effective_from: "2026-01-01", note: "Một người hành nghề không thực hiện nhiều DVKT cùng thời điểm, trừ gây mê hồi sức trong phẫu thuật, thủ thuật theo điểm m khoản 2 Điều 10 TT 13/2012/TT-BYT. QARICA bỏ qua dòng gây mê/gây tê/hồi sức." },
  ],
};

export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {
  REF_STAFF_LICENSE_EXPIRED: { status: "PARTIAL", checked_at: D, gaps: "Không xét ngoại lệ Điều 19 khoản 2 (người đang thực hành/chờ cấp phép, cấp cứu, huy động) vì dữ liệu không có; hạn lấy từ danh mục nhân sự do cơ sở nạp, chứng chỉ cũ chưa chuyển đổi (Điều 121) có thể không ghi hạn; chưa đọc NĐ 96/2023 về lộ trình chuyển đổi và hệ quả giảm trừ." },
  REF_STAFF_OTHER_SITE: { status: "PARTIAL", checked_at: D, gaps: "Không có lịch hành nghề thực tế ở cơ sở khác nên không xác định được trùng thời gian (điều kiện vi phạm của Điều 36 khoản 1); chỉ cảnh báo mức thấp khi có đăng ký còn hiệu lực cùng ngày." },
  XML_ICD_MAIN_MULTIPLE: { status: "FULL", checked_at: D, gaps: "" },
  XML_ICD_SECONDARY_OVER_12: { status: "FULL", checked_at: D, gaps: "" },
  XML_ICD_SEPARATOR: { status: "FULL", checked_at: D, gaps: "" },
  XML_HUYEN_NOT_NULL: { status: "FULL", checked_at: D, gaps: "" },
  XML_TRANSFER_OUT_MISMATCH: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm mã 2/5 ↔ MA_NOI_DEN; không kiểm MA_NOI_DEN đúng 5 ký tự/có trong danh mục cơ sở KBCB, không kiểm trường hợp thiên tai chuyển thuốc/VTYT." },
  XML_FIELD_TOO_LONG: { status: "PARTIAL", checked_at: D, gaps: "Kiểm MA_BENH_CHINH (7), MA_BENH_KT (100); theo chuẩn 3556 thêm MA_LOAI_KCB (10), MA_DOITUONG_KCB, GIAY_CHUYEN_TUYEN, MA_GIUONG (50). Các trường khác chưa kiểm độ dài." },
  XML_TOTAL_DRUG_VTYT_NOT_NULL: { status: "FULL", checked_at: D, gaps: "" },
  XML_OUTPATIENT_TO_INPATIENT_RATE: { status: "PARTIAL", checked_at: D, gaps: "Ngày nhập nội trú lấy theo ngày giường sớm nhất (không có trường riêng); chỉ cảnh báo khi mọi dòng cùng một MUC_HUONG ≤ 50%; không kiểm MUC_HUONG có đúng theo tỷ lệ hưởng từng loại hình." },
  DVKT_TRANSFER_CLS_CODE_FORMAT: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm cấu trúc mã; không đối chiếu được WWWWW với danh sách cơ sở liên kết/hợp đồng đã gửi BHXH." },
  XML_COPAY_OVER_6TLCS: { status: "PARTIAL", checked_at: D, gaps: "Không có dữ liệu 'tham gia BHYT liên tục đủ 5 năm'; không kiểm phần dư đã cộng vào T_BHTT; T_BNCCT_LK lấy từ file (do cổng BHXH cung cấp) và lương cơ sở là tham số người dùng." },
  XML_BED_CODE_FORMAT: { status: "PARTIAL", checked_at: D, gaps: "Chuẩn cũ H/T/C/K### (QĐ 3176) chỉ có bản quét OCR nhiễu, chưa xác nhận lại; chuẩn 3556 không kiểm số thứ tự 001..số giường của khoa, độ dài 50, MAKHOA có trong danh mục, và không nêu nhiều giường/ca." },
  DQ_INVALID_GENDER: { status: "PARTIAL", checked_at: D, gaps: "Chấp nhận thêm chữ 'nam/nữ/chưa xác định' cho file xuất HIS không phải XML thuần; chuẩn chỉ cho mã số 1/2/3." },
  DQ_TREAT_DAYS_MISMATCH: { status: "PARTIAL", checked_at: D, gaps: "Chưa kiểm loại 02/08 (số ngày có DVKT) và 05/07 (số ngày dùng thuốc dài nhất); khám bệnh 01 theo chuẩn 3556 không kiểm; chuẩn áp dụng (3176 hay 3556) là tham số cấu hình." },
  DQ_ZERO_TREAT_DAYS: { status: "PARTIAL", checked_at: D, gaps: "Ngưỡng 4 giờ phân biệt nội trú dưới 4 giờ là quy ước của hệ thống, không phải điều khoản của chuẩn dữ liệu; chuẩn áp dụng là tham số cấu hình." },
  REF_EQUIP_OVER_CAPACITY: { status: "PARTIAL", checked_at: D, gaps: "Văn bản tính số ca tối đa theo QUÝ trên mỗi máy; quy tắc dùng ngưỡng ngày cấu hình cho máy nên chỉ là ước tính. Nhận loại CĐHA theo tên dịch vụ; loại khác không tính tiền." },
  ICD_Z_PAID_BY_BHYT: { status: "PARTIAL", checked_at: D, gaps: "Không phân biệt được Z00 là khám định kỳ hay khám sức khỏe khác (xin việc...); chỉ xét mã đầu tiên thuộc nhóm." },
};

/** Quy tắc đã sửa logic (mã/nhãn không đổi) trong đợt này. */
export const LOGIC_REV_EXT: Record<string, number> = {
  XML_DOITUONG_KCB_INVALID: 3,
  XML_DOITUONG_KCB_REDUCED_BENEFIT: 3,
  XML_TRANSFER_IN_INCOMPLETE: 3,
  XML_BED_CODE_FORMAT: 2,
  REF_CARD_OUTSIDE_VALIDITY: 2,
  XML_TRANSFER_OUT_MISMATCH: 2,
  XML_TOTAL_BALANCE: 2,
  XML_COPAY_OVER_6TLCS: 3,
  XML_ICD_SEPARATOR: 2,
  XML_FIELD_TOO_LONG: 2,
  EQUIP_INSPECTION_DEADLINE_2026: 3,
  REF_EQUIP_OVER_CAPACITY: 2,
  REF_EQUIP_NO_DEVICE: 2,
  REF_EQUIP_UNKNOWN_DEVICE: 2,
  REF_EQUIP_INSPECTION_EXPIRED: 2,
  REF_STAFF_UNKNOWN: 2,
  ICD_Z_PAID_BY_BHYT: 2,
  REF_STAFF_REG_DEPT_MISMATCH: 2,
  REF_STAFF_REG_TIME_OUTSIDE: 2,
  ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: 2,
};
