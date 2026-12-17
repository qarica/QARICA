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
const TT24_2026 = "TT 24/2026/TT-BYT ngày 30/6/2026 (Bộ Y tế) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/24-byt.signed.pdf";

export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  REF_STAFF_LICENSE_EXPIRED: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: LUAT_KBCB, clause: "Điều 19 khoản 1 điểm a (phải có giấy phép hành nghề đang còn hiệu lực); Điều 27 khoản 2 (giấy phép hành nghề có thời hạn 05 năm); Điều 32 (gia hạn khi hết hạn); Điều 121 khoản 1 (chứng chỉ hành nghề cấp trước 01/01/2024 chuyển đổi sang giấy phép theo lộ trình của Chính phủ, gia hạn định kỳ 05 năm kể từ ngày chuyển đổi); Điều 19 khoản 2 và Điều 7 khoản 4 (ngoại lệ: người đang thực hành/chờ cấp phép dưới giám sát, cấp cứu, huy động thiên tai/dịch)", effective_from: "2024-01-01", note: "Chỉ xác nhận điều kiện hành nghề. Hệ quả giảm trừ chi phí BHYT, lộ trình chuyển đổi chứng chỉ cũ (NĐ 96/2023/NĐ-CP) chưa đọc bản gốc; hạn chứng chỉ/giấy phép lấy từ danh mục nhân sự do cơ sở nạp, không tự kiểm được chứng chỉ cũ không ghi hạn." },
  ],
  REF_STAFF_OTHER_SITE: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: LUAT_KBCB, clause: "Điều 36 khoản 1 (được đăng ký hành nghề tại nhiều cơ sở nhưng không được trùng thời gian khám bệnh, chữa bệnh giữa các cơ sở); khoản 3 (trường hợp không phải đăng ký hành nghề); Điều 37 khoản 3–4 (nội dung đăng ký: địa điểm, thời gian hành nghề)", effective_from: "2024-01-01", note: "Quy tắc chỉ là cảnh báo đối chiếu: đăng ký ở cơ sở khác KHÔNG phải vi phạm; chỉ trùng thời gian thực tế mới vi phạm, mà dữ liệu hiện có không có lịch thực tế tại cơ sở khác." },
  ],
  REF_STAFF_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 7 khoản 4 (cấm khám bệnh, chữa bệnh không đúng phạm vi hành nghề hoặc phạm vi hoạt động được phép, trừ cấp cứu hoặc huy động/điều động khi thiên tai, thảm họa, dịch nhóm A, tình trạng khẩn cấp); Điều 26 khoản 3 (Bộ trưởng Bộ Y tế quy định phạm vi hành nghề từng chức danh); Điều 39 khoản 1 (quyền hành nghề đúng phạm vi hành nghề)", effective_from: "2024-01-01", note: "Chưa đọc bản gốc TT 32/2023/TT-BYT (danh mục phạm vi hành nghề), NĐ 96/2023/NĐ-CP khoản 3 Điều 10 và CV 3231/BYT-KCB, CV 1715/BHXH-CSYT mà mã nguồn dẫn: không suy nội dung từ văn bản thứ cấp. Quy tắc chỉ cảnh báo đối chiếu, không tính tiền." },
  ],
  REF_STAFF_NOT_BHYT_REGISTERED: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 19 khoản 1 điểm b (phải đăng ký hành nghề, trừ khoản 3 Điều 36); Điều 36–38 (nguyên tắc, nội dung, trách nhiệm đăng ký hành nghề)", effective_from: "2024-01-01", note: "Luật chỉ quy định ĐĂNG KÝ HÀNH NGHỀ tại cơ sở. 'Danh sách nhân sự đăng ký KCB BHYT' của cơ quan BHXH là danh sách khác, chưa có văn bản gốc nào được đọc nêu nghĩa vụ này hay hệ quả thanh toán → chỉ đối chiếu, không xuất toán." },
  ],
  REF_STAFF_REG_DEPT_MISMATCH: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 36 khoản 2 (đăng ký làm việc một hoặc nhiều vị trí chuyên môn trong cùng cơ sở); Điều 37 khoản 2–4 (nội dung đăng ký: chức danh, vị trí, địa điểm, thời gian)", effective_from: "2024-01-01", note: "Luật không quy định đăng ký theo từng khoa BHYT; ràng buộc khoa là của danh sách đăng ký KCB BHYT (văn bản BHXH chưa đọc). Luân chuyển/trực/hội chẩn có thể hợp lệ." },
  ],
  REF_STAFF_REG_TIME_OUTSIDE: [
    { kind: "LAW", verification: "PARTIAL", source: LUAT_KBCB, clause: "Điều 36 khoản 1 (không trùng thời gian giữa các cơ sở); Điều 37 khoản 4 (thời gian hành nghề là nội dung đăng ký)", effective_from: "2024-01-01", note: "Khung giờ/ngày đăng ký KCB BHYT theo khoa là dữ liệu của danh sách đăng ký (văn bản BHXH chưa đọc); thực hiện ngoài khung giờ không tự là vi phạm (trực, tăng cường, cấp cứu)." },
  ],
  EQUIP_INSPECTION_DEADLINE_2026: [
    { kind: "LAW", verification: "PARTIAL", source: TT24_2026, clause: "Điều 3 (sửa Điều 8 TT 05/2022/TT-BYT): thiết bị tại khoản 1–6 Điều 5 TT 05/2022 mua sắm sau 30/6/2027 phải kiểm định an toàn và tính năng kỹ thuật theo quy trình; mua sắm trước 01/7/2027 phải hoàn thành kiểm định trước 01/01/2028. Điều 4: hiệu lực 01/7/2026, TT 59/2025/TT-BYT hết hiệu lực từ ngày này", effective_from: "2026-07-01", note: "Mốc cũ 31/12/2026 (TT 59/2025) đã bị thay. Chưa đọc Điều 5 TT 05/2022/TT-BYT (nhóm thiết bị phải kiểm định) nên không xác định được thiết bị nào thuộc phạm vi; dữ liệu cũng không có ngày mua sắm. Quy tắc chỉ nhắc bổ sung thông tin hạn kiểm định." },
  ],
  DQ_INVALID_GENDER: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: "QĐ 130/QĐ-BYT ngày 18/01/2023 (chuẩn dữ liệu đầu ra; diễn giải GIOI_TINH nguồn '130' trong bảng chuẩn của dự án, không bị 3556 sửa)", clause: "Bảng 1, GIOI_TINH: Số, tối đa 1 — 1: Nam; 2: Nữ; 3: Chưa xác định", effective_from: "2023-01-18", note: "Căn cứ đúng là QĐ 130 (không phải QĐ 3556 như bảng nền ghi). " + QD3556_NOTE },
  ],
  XML_FIELD_TOO_LONG: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1: MA_BENH_CHINH (chuỗi, tối đa 7); MA_BENH_KT (tối đa 100); MA_LOAI_KCB (tối đa 10, tăng từ 3556)", effective_from: "2026-11-18", note: QD3556_NOTE + " Quy tắc mới kiểm 3 trường này; các trường khác chưa kiểm độ dài." },
  ],
  XML_ICD_OTHER_OVERLAP: [
    { kind: "DATA_STANDARD", verification: "PARTIAL", source: QD3556, clause: "Bảng 1, MA_BENH_KHAC: mã chẩn đoán nghi ngờ/theo dõi/phân biệt đã loại trừ khi ra viện; MA_BENH_KT: không ghi các chẩn đoán nghi ngờ đã loại trừ", effective_from: "2026-11-18", note: "Chuẩn không nêu tường minh 'MA_BENH_KHAC không được trùng mã chính/kèm theo'; đây là suy luận từ hai định nghĩa loại trừ nhau → chỉ cảnh báo đối chiếu. " + QD3556_NOTE },
  ],
  XML_HUYEN_NOT_NULL: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1 (và các bảng khác có trường): MAHUYEN_CU_TRU — 'Để giá trị null'", effective_from: "2026-11-18", note: QD3556_NOTE },
  ],
  XML_COPAY_OVER_6TLCS: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, T_BNCCT_LK (cùng chi trả lũy kế trong năm tài chính do cổng BHXH cung cấp); T_BNCCT và T_BHTT: nếu lũy kế > 6 tháng lương cơ sở VÀ tham gia BHYT liên tục từ đủ 5 năm thì T_BNCCT = 6 TLCS − T_BNCCT_LK, phần còn lại cộng vào T_BHTT", effective_from: "2026-11-18", note: "Điều kiện 'tham gia BHYT liên tục đủ 5 năm' không có trong dữ liệu → chỉ cảnh báo đối chiếu (mức TRUNG BÌNH), số 'phần dư' là phần chuyển sang quỹ, không phải số xuất toán. Lương cơ sở là tham số nhập khi rà soát. " + QD3556_NOTE },
  ],
  XML_TRANSFER_OUT_MISMATCH: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1: MA_LOAI_RV — mã 2 chuyển tuyến/chuyển cơ sở KBCB theo yêu cầu chuyên môn, mã 5 theo yêu cầu người bệnh; MA_NOI_DEN — mã cơ sở nơi chuyển người bệnh đến, để trống nếu không chuyển", effective_from: "2026-11-18", note: QD3556_NOTE },
  ],
  XML_TRANSFER_IN_INCOMPLETE: [
    { kind: "DATA_STANDARD", verification: "PARTIAL", source: QD3556, clause: "Bảng 1: MA_NOI_DI (ghi khi chuyển tuyến, hoặc khám lại theo giấy hẹn khoản 6 Điều 6 TT 30/2020, hoặc lĩnh thuốc tại TYT xã); GIAY_CHUYEN_TUYEN (số phiếu chuyển hoặc số phiếu hẹn khám lại)", effective_from: "2026-11-18", note: "Mã MA_DOITUONG_KCB '1.3' (chuyển đến) lấy từ QĐ 3276/QĐ-BYT chưa đọc bản gốc trong đợt này; hai trường có thể hợp lệ ở trường hợp khác 1.3 nên nhánh 'có phiếu nhưng không phải 1.3' chỉ là đối chiếu. " + QD3556_NOTE },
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
  XML_FIELD_TOO_LONG: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm MA_BENH_CHINH (7), MA_BENH_KT (100), MA_LOAI_KCB (10, chuẩn 3556); các trường khác (vd MA_DOITUONG_KCB tối đa 50, MA_GIUONG 50, GIAY_CHUYEN_TUYEN 50) chưa kiểm độ dài." },
  XML_COPAY_OVER_6TLCS: { status: "PARTIAL", checked_at: D, gaps: "Không có dữ liệu 'tham gia BHYT liên tục đủ 5 năm'; không kiểm phần dư đã cộng vào T_BHTT; T_BNCCT_LK lấy từ file (do cổng BHXH cung cấp) và lương cơ sở là tham số người dùng." },
  XML_BED_CODE_FORMAT: { status: "PARTIAL", checked_at: D, gaps: "Chuẩn cũ H/T/C/K### (QĐ 3176) chỉ có bản quét OCR nhiễu, chưa xác nhận lại; chuẩn 3556 không kiểm số thứ tự 001..số giường của khoa, độ dài 50, MAKHOA có trong danh mục, và không nêu nhiều giường/ca." },
  DQ_INVALID_GENDER: { status: "PARTIAL", checked_at: D, gaps: "Chấp nhận thêm chữ 'nam/nữ/chưa xác định' cho file xuất HIS không phải XML thuần; chuẩn chỉ cho mã số 1/2/3." },
  DQ_TREAT_DAYS_MISMATCH: { status: "PARTIAL", checked_at: D, gaps: "Chưa kiểm loại 02/08 (số ngày có DVKT) và 05/07 (số ngày dùng thuốc dài nhất); khám bệnh 01 theo chuẩn 3556 không kiểm; chuẩn áp dụng (3176 hay 3556) là tham số cấu hình." },
  DQ_ZERO_TREAT_DAYS: { status: "PARTIAL", checked_at: D, gaps: "Ngưỡng 4 giờ phân biệt nội trú dưới 4 giờ là quy ước của hệ thống, không phải điều khoản của chuẩn dữ liệu; chuẩn áp dụng là tham số cấu hình." },
};

/** Quy tắc đã sửa logic (mã/nhãn không đổi) trong đợt này. */
export const LOGIC_REV_EXT: Record<string, number> = {
  XML_DOITUONG_KCB_INVALID: 2,
  XML_DOITUONG_KCB_REDUCED_BENEFIT: 2,
  XML_TRANSFER_IN_INCOMPLETE: 2,
  XML_TRANSFER_OUT_MISMATCH: 2,
  XML_TOTAL_BALANCE: 2,
  XML_COPAY_OVER_6TLCS: 2,
  XML_ICD_SEPARATOR: 2,
  EQUIP_INSPECTION_DEADLINE_2026: 2,
};
