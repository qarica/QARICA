import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G2 (căn cứ pháp lý, đối chiếu logic, số hiệu sửa logic). CHỈ nhóm này được sửa file này.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json). Giá trị ghi đè bảng nền cùng khóa.
 * Đợt 17/12/2026: đọc bản gốc TT 39/2024/TT-BYT (datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt.pdf, có lớp chữ) toàn văn Điều 4a–4d và Điều 2;
 * QĐ 3556/QĐ-BYT file Excel đính kèm (Bảng 3, TYLE_TT_DV); NĐ 96/2023/NĐ-CP Điều 67 khoản 3 (bản quét, OCR cục bộ trang 88).
 */
const TT39 = "TT 39/2024/TT-BYT (sửa đổi, bổ sung TT 35/2016/TT-BYT) — datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt.pdf";
const QD3556 = "QĐ 3556/QĐ-BYT ngày 18/11/2026 (sửa QĐ 3176, 4750, 130) – file Excel chuẩn dữ liệu đầu ra";
const T39_TRANS = "Điều 2 khoản 1, 4: hiệu lực 01/01/2025; khám/vào viện trước ngày đó áp dụng văn bản cũ (văn bản cũ chưa đọc → quy tắc không kết luận với ca trước 2025).";
const law = (clause: string, note?: string): LegalBasis => ({ kind: "LAW", verification: "ORIGINAL_READ", source: TT39, clause, effective_from: "2025-01-01", ...(note ? { note } : {}) });
const std3556 = (clause: string, note?: string): LegalBasis => ({ kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause, effective_from: "2026-11-18", ...(note ? { note } : {}) });

export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  EXAM_SECOND_SPECIALTY_FULL_PRICE: [
    law("Điều 4b khoản 3 (cùng một lần đến khám, khám thêm chuyên khoa: từ lần thứ 02 chỉ tính 30% giá, tối đa 02 lần giá một lần khám); khoản 4 (khám lại trong ngày tính là lần thứ 02 trở đi, trừ cấp cứu)", T39_TRANS),
    std3556("Bảng 3, TYLE_TT_DV (tiền khám: lần 1 = 100, lần 2–4 = 30, lần 5 = 10, từ lần 6 = 0; ví dụ khám lần 2 DON_GIA_BH 40.000, TYLE_TT_DV 30)"),
  ],
  EXAM_VISIT_RATIO_SCALE: [
    law("Điều 4b khoản 3 (từ lần 2 chỉ 30%, tổng tối đa 02 lần giá một lần khám: 100+30+30+30+10 = 200 → lần 5 = 10%, từ lần 6 = 0)", T39_TRANS + " Thang 100/30/30/30/10/0 phù hợp trần 2 lần giá; chính thang được nêu ở QĐ 3556."),
    std3556("Bảng 3, TYLE_TT_DV: 100 lần 1; 30 lần 2–4; 10 lần 5; 0 từ lần 6", "Là quy định CÁCH GHI dữ liệu; căn cứ thanh toán là TT 39 Điều 4b khoản 3."),
  ],
  EXAM_OVER_CAPACITY: [
    law("Điều 4b khoản 5 (bàn khám > 65 lượt/08 giờ/ngày: từ lượt 66 chỉ 50% giá; 03 tháng liên tiếp còn vượt thì không thanh toán từ lượt 66; 10 giờ = 81 lượt); Điều 4c khoản 7 (chỉ áp dụng giữa BHXH và cơ sở, không áp cho đồng chi trả); khoản 8 (không áp dụng trong thiên tai, dịch bệnh có thông báo)", T39_TRANS),
  ],
  ADMIN_EXAM_OVER_65_PER_DESK: [
    law("Điều 4b khoản 5; Điều 4c khoản 7, 8 (như EXAM_OVER_CAPACITY)", T39_TRANS + " Đơn vị của văn bản là BÀN KHÁM; file chỉ có người khám/khoa nên chỉ là chỉ báo sàng lọc."),
  ],
  EXAM_EMERGENCY_ADMIT: [
    law("Điều 4b khoản 1 (không đăng ký khám tại khoa khám bệnh mà vào thẳng khoa lâm sàng → không thanh toán tiền khám); Điều 4c khoản 1 điểm c (vào khoa cấp cứu, thời gian ≤ 04 giờ vẫn thanh toán tiền khám)", T39_TRANS),
  ],
  EXAM_IN_INPATIENT_WARD: [
    law("Điều 4b khoản 1, 2 (đăng ký khám tại khoa khám bệnh rồi khám chuyên khoa tại khoa lâm sàng vẫn tính như khám tại khoa khám bệnh)", T39_TRANS),
  ],
  BED_OVER_CAPACITY: [
    law("Điều 4c khoản 4 điểm c (bệnh viện thay đổi quy mô giường theo khoản 3 Điều 67 NĐ 96/2023: số giường bổ sung thanh toán theo giá được cấp có thẩm quyền phê duyệt); Điều 2 khoản 5 (từ 01/01/2025 hợp đồng KCB BHYT phải thể hiện số giường bệnh làm căn cứ xác định thanh toán)"),
    { kind: "LAW", verification: "ORIGINAL_READ", source: "NĐ 96/2023/NĐ-CP — datafiles.chinhphu.vn/cpp/files/vbpq/2024/01/96-nd.signed.pdf (bản quét, OCR cục bộ)", clause: "Điều 67 khoản 3 (thay đổi quy mô giường dưới 10% tổng quy mô ghi trong giấy phép và tối đa 30 giường, phải báo cáo bằng văn bản với cơ quan quản lý trực tiếp)", effective_from: "2024-01-01", note: "Hiệu lực NĐ 96/2023 lấy theo Điều 2 của nghị định chưa đọc; ngày ghi ở đây là tạm — cần xác minh." },
    { kind: "BUSINESS", verification: "PARTIAL", source: "Cấu hình cơ sở (số giường thực kê theo Mẫu 01/hợp đồng)", clause: "Hệ quả thanh toán khi số người nằm vượt số giường thực kê không được nêu trong TT 39 Điều 4c, Điều 2 và NĐ 96 Điều 67 đã đọc", effective_from: "2025-01-01", note: "Chỉ cảnh báo đối chiếu sổ giường; không quy giảm trừ." },
  ],
};

const D = "2026-12-17";
export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {
  BED_SHORT_STAY: { status: "FULL", checked_at: D, gaps: "" },
  BED_STATISTICAL_EXCESS: { status: "PARTIAL", checked_at: D, gaps: "KET_QUA_DTRI = 4 (nặng hơn) được cộng +1 dù văn bản chỉ nêu nặng xin về (mã 6) hoặc xin ra viện — nới để không báo sai; thiếu mã kết quả/loại ra viện → chỉ báo khi vượt cả hai cách tính; đếm theo số lượng gốc, không tính tiền." },
  BED_MULTI_DEPT_DAY_OVER: { status: "PARTIAL", checked_at: D, gaps: "Chỉ xét ngày mọi dòng giường có số lượng ≤ 1, đơn giá, tỷ lệ; giờ nằm từng khoa lấy từ order_at/result_at (thiếu giờ ở ≥3 khoa → cảnh báo không tính tiền); phân bổ tiền về dòng là quy ước." },
  BED_FOLDING_FULL_PRICE: { status: "PARTIAL", checked_at: D, gaps: "Nhận diện băng ca/giường gấp bằng ký tự K của mã giường chuẩn cũ; chuẩn QĐ 3556 không còn ký hiệu K nên file chuẩn mới không nhận diện được (không kết luận)." },
  BED_SHARED_UNDERPAID_RATIO: { status: "PARTIAL", checked_at: D, gaps: "Ngưỡng trùng > 4 giờ lấy từ CV 644/TTKS-NV (chưa tìm được bản gốc) — chặt hơn văn bản (chỉ nêu 'cùng một thời điểm'); tỷ lệ ghép 3 người dùng 33% trong khi văn bản ghi 1/3." },
  BED_OVER_CAPACITY: { status: "PARTIAL", checked_at: D, gaps: "Số giường thực kê là cấu hình cơ sở; văn bản không nêu hệ quả thanh toán khi vượt; chỉ cảnh báo đối chiếu." },
  EXAM_SECOND_SPECIALTY_FULL_PRICE: { status: "PARTIAL", checked_at: D, gaps: "Chuyên khoa khác nhau suy từ mã khám khác nhau; không phân biệt khám lại trong ngày do cấp cứu (tính lần mới); thiếu visit_id/giờ thì không tính tiền." },
  EXAM_VISIT_RATIO_SCALE: { status: "PARTIAL", checked_at: D, gaps: "Số lần khám là cận dưới đếm theo dòng khám trong một mã đợt; không phân biệt các lần đến khám khác nhau trong cùng mã liên kết; ngoại lệ cấp cứu (khoản 4) không có dữ liệu." },
  EXAM_OVER_CAPACITY: { status: "PARTIAL", checked_at: D, gaps: "Đơn vị văn bản là bàn khám (file chỉ có bác sĩ chỉ định); không có số giờ tổ chức khám (ngưỡng 65/8 giờ), lượt ngoài BHYT, lịch sử 03 tháng, thông báo thiên tai/dịch bệnh; không tính tiền." },
  ADMIN_EXAM_OVER_65_PER_DESK: { status: "PARTIAL", checked_at: D, gaps: "Nhóm theo người khám + khoa + ngày chỉ là chỉ báo bàn khám; thiếu giờ tổ chức khám, lượt ngoài BHYT, lịch sử 03 tháng, thông báo thiên tai/dịch bệnh; không tính tiền." },
  EXAM_EMERGENCY_ADMIT: { status: "PARTIAL", checked_at: D, gaps: "XML không có trường luồng đăng ký khám tại khoa khám bệnh → chỉ 'cần đối chiếu', không tính tiền." },
  EXAM_IN_INPATIENT_WARD: { status: "PARTIAL", checked_at: D, gaps: "Không có dữ liệu luồng đăng ký khám → chỉ 'cần đối chiếu', không tính tiền." },
  EXAM_PICKUP_ONLY: { status: "PARTIAL", checked_at: D, gaps: "Chỉ xét khi loại KCB của ca là đúng mã 07; ca nhiều loại hình ghi 'a;b' không nhận diện; hệ quả thanh toán tiền khám do mã 07 không thuộc đối tượng đi KCB. Giữ tính tiền công khám: sổ tay chuyên đề giám định (trang KHÁM, mục 15, dẫn QĐ 824/QĐ-BYT) xếp tiền khám ở người bệnh lĩnh thuốc theo hẹn không khám là nội dung giảm trừ; TT 39/2024 Điều 4b không có khoản riêng." },
};

export const LOGIC_REV_EXT: Record<string, number> = {
  BED_STATISTICAL_EXCESS: 2, BED_SHORT_STAY: 2, BED_MULTI_DEPT_DAY_OVER: 2, BED_FOLDING_FULL_PRICE: 3,
  BED_SURGICAL_PRICE_OVER_10_DAYS: 2, BED_SURGICAL_PRICE_BEFORE_SURGERY: 2, BED_SURGICAL_PRICE_NO_PROCEDURE: 2,
  EXAM_EMERGENCY_ADMIT: 2, EXAM_IN_INPATIENT_WARD: 2, EXAM_OVER_CAPACITY: 2, ADMIN_EXAM_OVER_65_PER_DESK: 2,
  EXAM_SECOND_SPECIALTY_FULL_PRICE: 2, EXAM_VISIT_RATIO_SCALE: 2,
  EXAM_PICKUP_ONLY: 2,
};
