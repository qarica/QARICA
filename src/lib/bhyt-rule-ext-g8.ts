import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G8: điều kiện thanh toán chung của một DVKT theo TT 35/2016/TT-BYT (đã sửa bởi TT 39/2024/TT-BYT), đọc ngày 30/12/2026.
 * Nguồn đọc: lớp chữ của 17/VBHN-BYT (cổng Chính phủ) và bản toàn văn TT 35/2016 hợp nhất trên caselaw.vn (hai nguồn khớp nhau); bảng Danh mục là OCR
 * nên chưa đối chiếu ảnh trang bản ký số → PARTIAL. Mọi quy tắc nhóm này chỉ cảnh báo đối chiếu, không tính tiền.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json).
 */
const SRC = "Thông tư 35/2016/TT-BYT (hợp nhất tại 17/VBHN-BYT ngày 31/12/2024, gồm sửa đổi của TT 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf";
const TT39 = "Thông tư 39/2024/TT-BYT ngày 17/11/2024 — https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/171885/VanBanGoc_631518.pdf";
const NOTE = "Quy tắc chỉ cảnh báo đối chiếu, không tính tiền.";
const p = (source: string, clause: string, note: string, kind: LegalBasis["kind"] = "LAW"): LegalBasis => ({ kind, verification: "PARTIAL", source, clause, effective_from: "2025-01-01", note: `${note} ${NOTE}` });

export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  DVKT_NO_APPROVED_PRICE: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "QARICA — cách quy tắc đọc dữ liệu XML (30/12/2026)", clause: "Phần chưa kiểm được", effective_from: "2025-01-01", note: "Chỉ xét MA_NHOM 1, 2, 3, 8, 9, 18; bỏ mã chuyển gửi (.K./.C.) và mã đuôi 0000; mã nội bộ chưa ánh xạ được mã tương đương thì ghi thiếu tham chiếu; không xét giai đoạn hiệu lực giá; trường hợp thanh toán khi chưa có giá (TT 39 Điều 4đ khoản 1) không nhận diện được." },
    p(SRC, "Điều 3 khoản 1 điểm c", "Quỹ BHYT thanh toán DVKT khi đủ ba điều kiện: được cấp có thẩm quyền phê duyệt thực hiện tại cơ sở (điểm a), thực hiện theo quy trình chuyên môn được phê duyệt (điểm b), giá dịch vụ được cấp có thẩm quyền phê duyệt (điểm c). Đã đọc điều khoản qua bản toàn văn; chưa đối chiếu ảnh trang bản ký số."),
    p(TT39, "Điều 1 khoản 4, Điều 4đ khoản 1", "DVKT chưa có mức giá, hoặc không thực hiện tiếp được do diễn biến bệnh, được thanh toán theo nghị định của Chính phủ: thiếu giá trong bảng đã nạp chưa đủ để kết luận không thanh toán."),
  ],
  DVKT_EQUIV_CODE_NOT_SHARED: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "QARICA — cách quy tắc đọc dữ liệu XML (30/12/2026)", clause: "Phần chưa kiểm được", effective_from: "2025-01-01", note: "Đúng phạm vi như quy tắc giá; chỉ xét mã dạng XX.YYYY.ZZZZ (bỏ đuôi _GT/_TB/_TT); danh mục mã dùng chung là bảng QARICA đã nạp, chưa phân biệt mã đã bị thay theo thời điểm." },
    p(SRC, "Điều 3 khoản 1 điểm c", "Giá BHYT được áp theo mã tương đương của dịch vụ; mã không có trong danh mục mã dùng chung thì không tra được giá được phê duyệt. Danh mục mã dùng chung là dữ liệu QARICA đã nạp, chưa đối chiếu số hiệu văn bản ban hành danh mục.", "DATA_STANDARD"),
  ],
  DVKT_DM3_NOT_YET_COVERED: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "QARICA — cách quy tắc đọc dữ liệu XML (30/12/2026)", clause: "Phần chưa kiểm được", effective_from: "2025-01-01", note: "Nhận diện theo tên dịch vụ (giải trình tự gene + tác nhân, bùn, nước khoáng, dưỡng sinh, ANA 17); tên HIS khác cách viết có thể bỏ sót; không đọc mã phạm vi (PHAM_VI) của dòng." },
    p(SRC, "Điều 1 khoản 2, Điều 4 khoản 6 và Danh mục 3", "Quỹ BHYT tạm thời chưa thanh toán 16 DVKT tại Danh mục 3: HIV genotype, HBV genotype giải trình tự gene; điều trị bằng bùn; điều trị bằng nước khoáng; luyện tập dưỡng sinh; ANA 17 profile test; Helicobacter pylori, Chlamydia, Neisseria gonorrhoeae kháng thuốc, Vibrio cholerae, vi khuẩn kháng thuốc, Rubella virus, Influenza virus A, B giải trình tự gene; HPV, Enterovirus, EV71 genotype giải trình tự gene. Hai nguồn đọc khớp nhau và không ghi mục nào bị sửa đổi hoặc bãi bỏ."),
  ],
  DVKT_ROBOT_PAY_RATIO_OVER: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "QARICA — cách quy tắc đọc dữ liệu XML (30/12/2026)", clause: "Phần chưa kiểm được", effective_from: "2025-01-01", note: "Nhóm đối tượng ưu tiên không xác định được từ dữ liệu (mã thẻ, đối tượng): trên 40% luôn cảnh báo, từ trên 30% đến 40% cảnh báo thấp; không kiểm bệnh lý được liệt kê và cam kết tự lựa chọn." },
    p(SRC, "Điều 2 khoản 1 điểm a; Danh mục 1 mục 15 (Phẫu thuật nội soi có Robot)", "Cột 4: người bệnh thuộc nhóm đối tượng liệt kê (người hoạt động cách mạng, thương binh, quân nhân, công an, trẻ em dưới 6 tuổi, bảo trợ xã hội, hộ nghèo, vùng khó khăn...) thì quỹ thanh toán 40%, người bệnh tự trả 60%; đối tượng khác quỹ thanh toán 30%, người bệnh tự trả 70%. Cột 3: chỉ cho các bệnh lý được liệt kê và có cam kết tự lựa chọn trên hồ sơ bệnh án. Không thấy ghi chú sửa đổi mục 15."),
  ],
};

/** Chưa đối chiếu ảnh trang bản ký số nên chưa ghi tiến độ xác minh logic (bảng này chỉ nhận quy tắc có căn cứ đã đọc bản gốc); phần chưa kiểm được ghi trong căn cứ BUSINESS. */
export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {};

export const LOGIC_REV_EXT: Record<string, number> = {};
