import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G4 (căn cứ pháp lý, đối chiếu logic, số hiệu sửa logic). CHỈ nhóm này được sửa file này.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json). Giá trị ghi đè bảng nền cùng khóa.
 * Nguồn đã đọc 17/12/2026: 14/VBHN-BYT (PDF có lớp chữ, 53 trang), TT 24/2025/TT-BYT (PDF có lớp chữ), TT 15/2023/TT-BYT (PDF ảnh quét, đọc từng ảnh trang 2–9).
 * Chưa đọc được: QĐ 3833/QĐ-BYT ngày 19/12/2024 (giá tối đa máu mới; thuvienphapluat/caselaw/vbpl chặn, chưa tìm thấy bản gốc trên chinhphu.vn/moh.gov.vn).
 */
const D = "2026-12-17";
const VBHN14 = "14/VBHN-BYT (hợp nhất TT 04/2017/TT-BYT, 50/2017, 24/2025) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/8/14-vbhn-byt.pdf";
const TT24 = "TT 24/2025/TT-BYT — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/24-byt.pdf";
const TT15 = "TT 15/2023/TT-BYT (giá tối đa máu toàn phần, chế phẩm máu) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2023/7/15-byt.pdf";


export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  VTYT_IOL_OVER_PRICE_CAP: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT24, clause: "Điều 1 khoản 6 điểm a: STT 153 (N06.03.010 thủy tinh thể nhân tạo) cột 5 \"Mức thanh toán 3.000.000 đồng/1 thủy tinh thể\"; Điều 2 khoản 1 (hiệu lực 01/9/2025); Điều 3 khoản 2 (chuyển tiếp nội trú/ban ngày)", effective_from: "2025-09-01", note: "VBHN 14 Điều 3 khoản 2 điểm a và Điều 4 khoản 1: giá mua cao hơn mức cột 5 thì quỹ thanh toán theo mức cột 5, người bệnh tự chi trả phần chênh → giá mua/giá bệnh viện trên 3 triệu KHÔNG phải sai phạm; quy tắc chỉ báo khi số quỹ thanh toán (T_BHTT) hoặc đơn giá BHYT trên mỗi cái vượt 3 triệu." },
  ],
  VTYT_PL01_OVER_PAY_CAP: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: VBHN14, clause: "Phụ lục 01 cột 5: STT 143–151 (stent), 158 (khớp háng toàn phần 45/bán phần 35, gối 45, vai 35 triệu), 214 (máy tạo nhịp 1/2/3 buồng 42/70/240, phá rung 260 triệu), 279 (bộ đổ xi măng 40 triệu) và 174a (kích thích não sâu 240 triệu) — các mức này có trong lớp chữ PDF; Điều 3 khoản 2 điểm a; Điều 4 khoản 1", effective_from: "2017-06-01", note: "Mức 279 và 174a do TT 24/2025 (từ 01/9/2025). Đọc lớp chữ PDF 17/12/2026 (không xem lại ảnh trang). STT 150 (flow diverter) còn điều kiện lâm sàng phình động mạch não; engine chỉ kiểm mức." },
  ],
  VTYT_STENT_MULTI_PAYMENT: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT24, clause: "Điều 1 khoản 3 điểm b (sửa điểm c khoản 2 Điều 3 TT 04/2017): stent phủ thuốc thứ 2 = 1/2 giá mua ≤ 18.000.000 đ; stent thứ 3 và thứ 4 = 1/3 giá mua ≤ 12.000.000 đ mỗi stent; ví dụ nêu stent thứ 5 không thanh toán", effective_from: "2025-09-01", note: "Stent thứ nhất và thiết bị khác tính theo điểm b (trần 45 tháng lương cơ sở; stent theo mức cột 5 STT 144 = 36 triệu). Áp dụng cho một lần sử dụng DVKT đặt stent." },
  ],
  VTYT_TOTAL_OVER_45_SALARY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT24, clause: "Điều 1 khoản 3 điểm a (sửa điểm b khoản 2 Điều 3 TT 04/2017): tổng chi phí thiết bị y tế một lần sử dụng DVKT không vượt 45 tháng lương cơ sở; không áp dụng cho thiết bị có TỶ LỆ thanh toán tại cột 5; Ví dụ 1–3 (mức hưởng 100%/95%/80%, thiết bị có mức cột 5 được tính theo mức cột 5)", effective_from: "2025-09-01", note: "Đính chính đối chiếu: ngoại lệ chỉ nêu thiết bị có TỶ LỆ thanh toán (STT 330 hạt vi cầu Y-90, 40%); thiết bị có MỨC thanh toán cột 5 vẫn nằm trong tổng nhưng tính theo mức cột 5 (Ví dụ 2, 3). Stent phủ thuốc thứ 2 trở đi tính riêng theo điểm c." },
  ],
  BLOOD_PRICE_OVER_MAX: [
    { kind: "LAW", verification: "PARTIAL", source: TT15, clause: "Điều 3 khoản 1–9 (bảng giá tối đa theo thể tích/đơn vị; đối chiếu khớp bảng trong mã), khoản 10 điểm a–c (cộng tối đa 17.000 đ vận chuyển, 17.000 đ kháng thể bất thường, 210.000 đ NAT), điểm d và khoản 11 (xét nghiệm bắt buộc được thu/thanh toán theo giá cấp có thẩm quyền, không giới hạn); Điều 7 (hiệu lực 15/9/2023)", effective_from: "2023-09-15", note: "PARTIAL: QĐ 3833/QĐ-BYT ngày 19/12/2024 thay mức giá tối đa Điều 3 (bản gốc QĐ 3833 chưa đọc được: thiếu bảng giá và ngày hiệu lực) → quy tắc chỉ đối chiếu bảng TT 15 cho ngày trước 19/12/2024; từ ngày đó ghi thiếu tham chiếu (không kết luận). Đã đọc Điều 3 trực tiếp qua ảnh trang gốc." },
  ],
  VTYT_OVER_DON_GIA_BH: [
    { kind: "LAW", verification: "PARTIAL", source: VBHN14, clause: "Điều 3 khoản 2 điểm a (căn cứ thanh toán: giá mua vào theo pháp luật đấu thầu, không vượt mức cột 5); Điều 4 khoản 1 (người bệnh tự chi trả phần chênh)", effective_from: "2017-06-01", note: "PARTIAL: DON_GIA_BH là trường danh mục thầu của cơ sở (chuẩn dữ liệu QĐ 3556 chưa đối chiếu trong đợt này); VBHN 14 không quy định riêng cột này. Chỉ cảnh báo đối chiếu, không quy tiền." },
  ],
  REF_VTYT_OVER_LIMIT: [
    { kind: "LAW", verification: "PARTIAL", source: VBHN14, clause: "Điều 4 khoản 3: thiết bị khó định lượng — cơ sở tự xây dựng định mức sử dụng và thông báo bằng văn bản cho BHXH; quỹ thanh toán = giá mua x định mức cho một lần sử dụng DVKT", effective_from: "2017-06-01", note: "PARTIAL: định mức là cấu hình của cơ sở (không phải số quốc gia) và tính theo lần sử dụng DVKT; quy tắc so với định mức/ca trong danh mục cơ sở, cộng các dòng cùng mã trong ca. Quy tắc cũng kiểm định mức thuốc trong danh mục (không có căn cứ trong VBHN 14)." },
  ],
  REF_VTYT_NOT_IN_CATALOG: [
    { kind: "LAW", verification: "PARTIAL", source: VBHN14, clause: "Điều 2 khoản 1 và khoản 2 (danh mục TBYT cơ sở xây dựng; bảng kê Phụ lục 02 và QĐ phê duyệt kết quả lựa chọn nhà thầu gửi BHXH làm cơ sở thanh toán); Điều 3 khoản 1 (TBYT đã tính vào giá DVKT không thanh toán riêng); Điều 3 khoản 4 (TBYT tự sản xuất)", effective_from: "2017-06-01", note: "PARTIAL: VBHN 14 không nêu hậu quả \"không có trong danh mục thì không thanh toán\" bằng từ ngữ trực tiếp; danh mục cơ sở là dữ liệu cấu hình. Chỉ cảnh báo đối chiếu." },
  ],
  REF_VTYT_PAY_SEPARATELY: [
    { kind: "LAW", verification: "PARTIAL", source: TT24, clause: "Điều 2 khoản 2: bãi bỏ khoản 6 Điều 3 và cụm \"Không thanh toán riêng\" tại cột Ghi chú Phụ lục 01 TT 04/2017 từ 01/9/2025 (đã đọc trực tiếp); Điều 3 khoản 2 (chuyển tiếp nội trú/ban ngày)", effective_from: "2025-09-01", note: "VBHN 14 chỉ còn dòng \"(Được bãi bỏ)\" ở khoản 6 Điều 3 nên nội dung gốc trước 01/9/2025 và ghi chú Phụ lục cũ chưa đọc được từ bản hợp nhất → PARTIAL. Ghi chú \"không thanh toán riêng\" lấy từ danh mục cơ sở; quy tắc chỉ áp cho đợt trước 01/9/2025." },
  ],
  VTYT_OVERLAP_TENDER_MULTI_PRICE: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "Danh mục VTYT trúng thầu của cơ sở", clause: "Nhiều giai đoạn thầu cùng hiệu lực", effective_from: "2025-01-01", note: "Chồng giai đoạn thầu tự nó không phải vi phạm; giá thanh toán chỉ bị giới hạn ở giá trúng thầu còn hiệu lực của lô đã dùng. Chỉ cảnh báo, không tính tiền." },
  ],
  VTYT_DVKT_LINK_MISMATCH: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "Danh mục VTYT trúng thầu của cơ sở (cột DVKT liên kết)", clause: "Mã DVKT liên kết", effective_from: "2025-01-01", note: "VTYT được thanh toán theo DVKT thực sự sử dụng; sai mã liên kết là lỗi dữ liệu cần sửa trước khi gửi, văn bản không nói từ chối cả dòng. Chỉ cảnh báo, không tính tiền." },
  ],
  VTYT_IOL_OVER_EYES: [
    { kind: "BUSINESS", verification: "PARTIAL", source: "Nguyên tắc thanh toán VTYT theo số lượng thực tế sử dụng", clause: "Thể thủy tinh nhân tạo", effective_from: "2025-01-01", note: "Văn bản không ghi giới hạn 2 cái/đợt; trên 2 là bất thường đáng tra. Chỉ cảnh báo, không tính tiền." },
  ],
};

export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {
  VTYT_IOL_OVER_PRICE_CAP: { status: "FULL", checked_at: D, gaps: "Mức 3.000.000 đ/cái, hiệu lực 01/9/2025 kể cả chuyển tiếp nội trú ra viện từ ngày này, chỉ so số quỹ thanh toán (T_BHTT) hoặc đơn giá BHYT (giá bệnh viện/giá mua > 3 triệu không bị báo; thiếu dữ liệu → chưa đánh giá được). So với mức 100% (không nhân mức hưởng) nên không báo sai; test: vi phạm, biên 3 triệu, trước hiệu lực, giá bệnh viện, nhiều cái." },
  VTYT_PL01_OVER_PAY_CAP: { status: "PARTIAL", checked_at: D, gaps: "Nhận diện loại thiết bị theo tên dịch vụ; STT 150 (flow diverter) còn điều kiện phình động mạch não chưa kiểm; mức 279/174a chỉ áp từ 01/9/2025; không nhân mức hưởng." },
  VTYT_STENT_MULTI_PAYMENT: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kết luận (kèm tiền) khi mọi dòng stent có T_BHTT: so với cận trên theo trần 36 + 18 + 12 + 12 triệu (chưa so 1/2, 1/3 giá mua nên có thể bỏ sót); cùng ngày coi là một lần sử dụng DVKT; thiếu dữ liệu → chỉ cảnh báo, không tiền; chỉ nhận diện stent mạch vành phủ thuốc theo tên." },
  VTYT_TOTAL_OVER_45_SALARY: { status: "PARTIAL", checked_at: D, gaps: "Gộp theo ngày của đợt (HIS không liên kết VTYT→DVKT) nên có thể gộp nhiều lần dùng DVKT; chỉ so mức 100% (chưa nhân mức hưởng 95%/80% và cùng chi trả 6 tháng lương); loại Y-90, tính thiết bị cột 5 theo mức, chỉ 1 stent phủ thuốc vào tổng; chỉ cảnh báo, không quy tiền." },
};

/** Tăng số hiệu cho quy tắc đã sửa logic (mã/nhãn không đổi): ruleMasterVersion đổi theo. */
export const LOGIC_REV_EXT: Record<string, number> = {
  VTYT_IOL_OVER_PRICE_CAP: 2,
  VTYT_STENT_MULTI_PAYMENT: 2,
  VTYT_TOTAL_OVER_45_SALARY: 3,
  BLOOD_PRICE_OVER_MAX: 2,
  VTYT_OVER_DON_GIA_BH: 2,
  REF_VTYT_OVER_LIMIT: 2,
  VTYT_OVERLAP_TENDER_MULTI_PRICE: 2,
  VTYT_DVKT_LINK_MISMATCH: 2,
  VTYT_IOL_OVER_EYES: 2,
};
