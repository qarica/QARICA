import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G1A (căn cứ pháp lý, đối chiếu logic, số hiệu sửa logic). CHỈ nhóm này được sửa file này.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json). Giá trị ghi đè bảng nền cùng khóa.
 * Nguồn đọc: 17/VBHN-BYT (52 trang, đọc trực tiếp ảnh trang 21–27, 31–32, 34, 39–42, 47–52 ngày 17/12/2026).
 */
const D = "2026-12-17";
export const LEGAL_EXT: Record<string, LegalBasis[]> = {
  CDHA_CT64_MULTI_PER_DAY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 1, mục 4 (trang 22): Chụp CT 64–128 dãy, điều kiện 1", effective_from: "2025-01-01", note: "Với các chỉ định a–l (động/tĩnh mạch, mạch tạng, tưới máu, đánh giá ung thư, mô phỏng xạ trị, dựng hình 3D khí đạo, ngực khi suy hô hấp/trẻ <6 tuổi, vùng sọ-mặt dị tật, xương đá): trường hợp chụp từ hai vị trí trở lên thanh toán tối đa bằng giá CT toàn thân; điều kiện 2 (toàn thân đánh giá u/đa chấn thương) thanh toán theo giá CT toàn thân; trường hợp khác thanh toán theo giá CT 1–32 dãy. Mục sửa bởi TT 13/2020 (10/8/2020) và TT 39/2024 (01/01/2025). Văn bản KHÔNG nêu mốc 'trong ngày': quy tắc đếm số lượng >1 theo ngày là cách sàng lọc, không biết chỉ định a–l hay trường hợp khác nên không xác định tiền. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  CDHA_INTERVAL_PET_CT_1Y: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 1, mục 7 (trang 24–26): Chụp PET/CT", effective_from: "2025-01-01", note: "Điều kiện 1 chẩn đoán ung thư: 01 lần cho lần chẩn đoán đầu tiên; điều kiện 2 (đã chẩn đoán ung thư): không quá 01 lần/12 tháng/người bệnh cho các chỉ định a–c; điều kiện 3 (lymphoma, phổi không tế bào nhỏ, đại trực tràng, thực quản, vòm): không quá 02 lần/12 tháng trong 12 tháng đầu kể từ khi chẩn đoán; điều kiện 4 mô phỏng xạ trị thanh toán theo giá Xạ trị sử dụng CT mô phỏng. Quy tắc dùng mốc 365 ngày giữa hai lần: không phân biệt được ngoại lệ 02 lần/12 tháng (điều kiện 3) và mô phỏng xạ trị (điều kiện 4) nên chỉ cảnh báo, không xác định tiền. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 109 (trang 51)", effective_from: "2025-01-01", note: "Siêu âm Doppler tim: không thanh toán khi thực hiện cùng siêu âm tim có cản âm khi chỉ định thực hiện cùng một thời điểm. Mục sửa bởi TT 39/2024 (chú thích 84), hiệu lực 01/01/2025; lượt vào viện trước ngày này thiếu dữ liệu, không áp hồi tố. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 104 (trang 50)", effective_from: "2025-01-01", note: "Lập trình máy tạo nhịp tim: không thanh toán thêm DVKT Điện tâm đồ trong cùng thời điểm lập trình. Mục sửa bởi TT 39/2024 (chú thích 83), hiệu lực 01/01/2025; lượt vào viện trước ngày này thiếu dữ liệu, không áp hồi tố. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 103 (trang 50)", effective_from: "2016-12-01", note: "Bơm rửa phế quản: không thanh toán thêm DVKT Nội soi phế quản (văn bản không nêu mốc thời gian; quy tắc dùng cùng ngày y lệnh trong cùng ca). Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 46 (trang 40)", effective_from: "2016-12-01", note: "Các DVKT châm tê: khi thực hiện phẫu thuật, thủ thuật không thanh toán thêm DVKT châm tê. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 108 (trang 51)", effective_from: "2016-12-01", note: "Làm lại thành âm đạo, tầng sinh môn: không thanh toán đối với khâu tầng sinh môn, thành âm đạo trong cuộc đẻ. Quy tắc không phân biệt được 'khâu trong cuộc đẻ' với phẫu thuật làm lại riêng sau đẻ nên cần đối chiếu hồ sơ. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 105, 106, 107 (trang 50–51)", effective_from: "2016-12-01", note: "Ghép vật liệu thay thế da điều trị vết thương/vết bỏng (105), rạch hoại tử bỏng giải thoát chèn ép (106), khâu cầm máu/thắt mạch cấp cứu chảy máu trong bỏng sâu (107): không thanh toán thêm DVKT Thay băng bỏng. Quy tắc dùng cùng ngày y lệnh để xấp xỉ. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_ENTROPION_WITH_ANESTHESIA: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Điều 4d khoản 11 (trang 15–16)", effective_from: "2025-01-01", note: "Giá phẫu thuật đã gồm gây mê/gây tê trừ chuyên khoa Mắt: phẫu thuật Mắt có gây mê thì gây mê thanh toán riêng theo giá gây mê phẫu thuật mắt được duyệt. Quy tắc chỉ nhận diện phẫu thuật quặm và luôn là cảnh báo cần đối chiếu (không xác định tiền). Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA: [
    { kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Điều 4d khoản 11 (trang 15–16) — điều khoản đối lập", effective_from: "2025-01-01", note: "CHỈ đọc điều khoản đối lập: giá thủ thuật chưa gồm gây mê (trừ khi ghi cụ thể đã gồm), gây mê của thủ thuật khác mắt thanh toán theo giá dịch vụ gây mê khác được duyệt. Căn cứ riêng của quy tắc (chuyên đề 'gây mê khác') CHƯA đọc bản gốc nên chỉ cảnh báo, không xác định tiền; chỉ vi phạm khi tên dịch vụ nội soi ghi rõ đã gồm gây mê." },
  ],
  PTTT_MULTI_PROCEDURE_RATIO: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Điều 4d khoản 2 (trang 13)", effective_from: "2025-01-01", note: "Nhiều can thiệp trong cùng một lần phẫu thuật: thanh toán theo phẫu thuật phức tạp nhất; kỹ thuật phát sinh ngoài quy trình: 50% giá nếu cùng kíp, 80% nếu thay kíp khác, thủ thuật phát sinh 80%. Dữ liệu không cho biết cùng lần mổ, ngoài quy trình hay thay kíp nên quy tắc chỉ cảnh báo, không tính tiền giảm trừ. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_CESAREAN_DRESSING_OVER_3: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Điều 4d khoản 4 điểm d (trang 14)", effective_from: "2025-01-01", note: "Thay băng vết mổ chiều dài trên 15 cm đến 30 cm trong điều trị nội trú: trường hợp mổ lấy thai áp dụng mức giá này nhưng tối đa không quá 03 lần. Quy tắc đếm số lượng theo tên dịch vụ và có dòng 'lấy thai' cùng ca; không kiểm điều kiện nội trú. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_BURN_BATH_OVER_CASE_CAP: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 1, mục 2 (trang 21) và Danh mục 2, mục 16 (trang 34)", effective_from: "2025-01-01", note: "Danh mục 1 mục 2 'Tắm điều trị bệnh nhân bỏng': 01 lần/đợt điều trị đối với vết bỏng ô nhiễm; tối đa 2 lần/tuần đối với vết bỏng nhiễm khuẩn nặng (trẻ em ≥10% diện tích cơ thể ở ≥2 vùng chi thể; người lớn ≥20% ở ≥3 vùng chi thể; vùng chi thể theo Lê Thế Trung); giá theo có/không gây mê. Danh mục 2 mục 16 'Tắm điều trị người bệnh trong hồi sức, cấp cứu bỏng' có cùng điều kiện. Tên dịch vụ mà quy tắc nhận diện ('tắm điều trị bệnh nhân bỏng') khớp Danh mục 1 mục 2; ghi chú 'ghi nhầm Danh mục 1 mục 2' trước đây là CHƯA đúng — cả hai mục đều tồn tại. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_CORONARY_SUPPORT: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 51 (trang 40–41)", effective_from: "2025-01-01", note: "Siêu âm trong lòng mạch / Đo dự trữ lưu lượng động mạch vành FFR / iVUS / siêu âm nội mạch: có thực hiện can thiệp tim mạch. Quy tắc chỉ đối chiếu có dịch vụ can thiệp cùng ca theo tên; không xác nhận chỉ định lâm sàng. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_BRAF_RECORD: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 97", effective_from: "2025-01-01", note: "Xét nghiệm đột biến gen BRAF: chẩn đoán đột biến gen trong điều trị ung thư đại trực tràng hoặc ung thư tuyến giáp (trang 49). Mục sửa bởi TT 39/2024, hiệu lực 01/01/2025. Quy tắc chỉ ghi nhận cần đối chiếu hồ sơ điều trị, không kết luận từ ICD. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_EGFR_RECORD: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 98", effective_from: "2025-01-01", note: "Xét nghiệm đột biến gen EGFR: chẩn đoán đột biến gen trong điều trị ung thư phổi không tế bào nhỏ (trang 50). Mục sửa bởi TT 39/2024, hiệu lực 01/01/2025. Quy tắc chỉ ghi nhận cần đối chiếu hồ sơ điều trị, không kết luận từ ICD. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
  DVKT_KRAS_RECORD: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 99", effective_from: "2025-01-01", note: "Xét nghiệm đột biến gen KRAS: chẩn đoán đột biến gen trong điều trị ung thư đại trực tràng (trang 50). Mục sửa bởi TT 39/2024, hiệu lực 01/01/2025. Quy tắc chỉ ghi nhận cần đối chiếu hồ sơ điều trị, không kết luận từ ICD. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." },
  ],
};
export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {
  CDHA_CT64_MULTI_PER_DAY: { status: "PARTIAL", checked_at: D, gaps: "Không biết chỉ định a–l hay trường hợp khác (giá khác nhau) nên không tính tiền; \"vị trí\" không có trong dữ liệu — dùng số lượng trong ngày làm xấp xỉ; văn bản không có mốc \"trong ngày\"; chưa xét CT 256 dãy trở lên (mục 5) và CT toàn thân." },
  CDHA_INTERVAL_PET_CT_1Y: { status: "PARTIAL", checked_at: D, gaps: "Không phân biệt chỉ định (chẩn đoán đầu/đã chẩn đoán/điều kiện 3 được 02 lần trong 12 tháng/mô phỏng xạ trị); dùng mốc 365 ngày ở mức cảnh báo, không tiền; mốc 12 tháng lịch chưa dùng." },
  DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO: { status: "PARTIAL", checked_at: D, gaps: "So khớp thời điểm chỉ định chính xác đến giây khi có; HIS ghi lệch giây cùng một phiếu chỉ định sẽ bị bỏ sót; không phân biệt siêu âm tim cản âm đủ điều kiện (mục 47)." },
  DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG: { status: "PARTIAL", checked_at: D, gaps: "So khớp thời điểm chỉ định chính xác đến giây; lệch giây cùng phiếu sẽ bị bỏ sót; nhận diện dịch vụ theo tên; chỉ áp cho lượt vào viện từ 01/01/2025." },
  DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY: { status: "PARTIAL", checked_at: D, gaps: "Văn bản không nêu mốc thời gian; quy tắc dùng cùng ngày y lệnh trong cùng ca (có thể bỏ sót khác ngày hoặc báo khi nội soi phục vụ mục đích khác); nhận diện theo tên." },
  DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY: { status: "PARTIAL", checked_at: D, gaps: "Nhận diện phẫu thuật/thủ thuật và châm tê theo tên; cùng ngày y lệnh là xấp xỉ \"khi thực hiện phẫu thuật, thủ thuật\"." },
  DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR: { status: "PARTIAL", checked_at: D, gaps: "Không phân biệt khâu trong cuộc đẻ với phẫu thuật làm lại riêng; nhận diện cuộc đẻ theo tên, loại trừ lấy thai; cùng ngày y lệnh." },
  DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING: { status: "PARTIAL", checked_at: D, gaps: "Nhận diện theo tên; cùng ngày y lệnh là xấp xỉ; thay băng bỏng riêng sau thủ thuật có thể hợp lệ (văn bản không nêu mốc thời gian)." },
  DVKT_PAIR_ENTROPION_WITH_ANESTHESIA: { status: "PARTIAL", checked_at: D, gaps: "Chỉ phẫu thuật quặm; không xét chuyên khoa Mắt khác, không phân biệt gây mê/gây tê; luôn là cảnh báo cần đối chiếu, không tiền." },
  PTTT_MULTI_PROCEDURE_RATIO: { status: "PARTIAL", checked_at: D, gaps: "Không xác định cùng lần mổ, kỹ thuật ngoài quy trình, cùng kíp hay thay kíp nên không tính tỷ lệ 50%/80%; chỉ cảnh báo dòng thứ hai ≥100%." },
  DVKT_CESAREAN_DRESSING_OVER_3: { status: "PARTIAL", checked_at: D, gaps: "Không kiểm điều kiện điều trị nội trú; nhận diện dịch vụ theo tên (trên 15 đến 30 cm); mổ lấy thai nhận diện theo tên dịch vụ cùng ca; \"lần\" lấy từ số lượng." },
  DVKT_CORONARY_SUPPORT: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm có dịch vụ can thiệp tim mạch cùng ca theo tên; không có kết luận Đạt về chỉ định; thiếu = cần đối chiếu hồ sơ." },
  DVKT_BRAF_RECORD: { status: "PARTIAL", checked_at: D, gaps: "Quy tắc không kết luận: chỉ ghi nhận cần đối chiếu hồ sơ điều trị (không dùng ICD để kết luận); điều kiện lâm sàng cần hồ sơ gốc." },
  DVKT_EGFR_RECORD: { status: "PARTIAL", checked_at: D, gaps: "Quy tắc không kết luận: chỉ ghi nhận cần đối chiếu hồ sơ ung thư phổi không tế bào nhỏ; điều kiện lâm sàng cần hồ sơ gốc." },
  DVKT_KRAS_RECORD: { status: "PARTIAL", checked_at: D, gaps: "Quy tắc không kết luận: chỉ ghi nhận cần đối chiếu hồ sơ điều trị ung thư đại trực tràng; điều kiện lâm sàng cần hồ sơ gốc." },
  DVKT_LUNG_SUPPORT: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm có thủ thuật đặt NKQ hai nòng cùng ca theo tên; không có kết luận Đạt về điều kiện; thiếu = cần đối chiếu hồ sơ." },
  DVKT_SLEEP_SUPPORT: { status: "PARTIAL", checked_at: D, gaps: "Chỉ kiểm có mã G47.3 trong ca; không xác nhận chẩn đoán lâm sàng; thiếu = cần đối chiếu hồ sơ." },
  DVKT_COMPLEX_RF_RECORD: { status: "PARTIAL", checked_at: D, gaps: "Quy tắc không kết luận: chỉ ghi nhận cần hồ sơ xác nhận loại nhịp và thất bại sóng cao tần thông thường." },
  DVKT_BURN_BATH_OVER_CASE_CAP: { status: "PARTIAL", checked_at: D, gaps: "Không xác định vết bỏng ô nhiễm hay nhiễm khuẩn nặng, tuổi, diện tích, số vùng, tuần điều trị; \"đợt\" lấy theo ca; mốc 1 lần/ca chỉ cảnh báo." },
};
/** Quy tắc đã sửa logic (hạ tiền → cảnh báo, điều kiện cùng thời điểm, bỏ đếm nhầm) mà mã/nhãn không đổi. */
export const LOGIC_REV_EXT: Record<string, number> = {
  DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE: 2,
  DVKT_PAIR_BLADDER_WASH_WITH_CATHETER: 2,
  DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS: 2,
  DVKT_PAIR_CABG_WITH_OTHER_CARDIAC: 2,
  DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY: 2,
  DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA: 2,
  DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY: 2,
  DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION: 2,
  DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR: 2,
  DVKT_PAIR_EAR_MEDICATION_WITH_WAX_REMOVAL: 2,
  DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER: 2,
  DVKT_PAIR_ESOPHAGECTOMY_WITH_JEJUNOSTOMY: 2,
  DVKT_PAIR_FNA_WITH_MGG_STAIN: 2,
  DVKT_PAIR_HYSTERECTOMY_WITH_ADNEXECTOMY: 2,
  DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST: 2,
  DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION: 2,
  DVKT_PAIR_JOINT_ASPIRATION_INJECTION_CO_TAY: 2,
  DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI: 2,
  DVKT_PAIR_JOINT_ASPIRATION_INJECTION_HANG: 2,
  DVKT_PAIR_KERATOMETRY_WITH_IOL_POWER_MEASUREMENT: 2,
  DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR: 2,
  DVKT_PAIR_LYMPH_DISSECTION_WITH_GASTRIC_SURGERY: 2,
  DVKT_PAIR_LYMPH_DISSECTION_WITH_LIVER_RESECTION: 2,
  DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY: 2,
  DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY: 2,
  DVKT_PAIR_NERVE_HARVEST_WITH_NERVE_GRAFT: 2,
  DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG: 2,
  DVKT_PAIR_PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY: 2,
  DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST: 2,
  DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY: 2,
  DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM: 2,
  DVKT_PAIR_STREPTOKINASE_WITH_PLEURAL_TAP: 2,
  DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE: 2,
  DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING: 2,
  DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY: 2,
  DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN: 2,
  DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION: 2,
  DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ: 2,
  DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN: 2,
  DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC: 2,
  DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC: 2,
  DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS: 2,
  DVKT_PAIR_XRAY_CHEST_TWO_VIEWS: 2,
  DVKT_PAIR_XRAY_KNEE_TWO_VIEWS: 2,
  DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS: 2,
  DVKT_OBSTETRIC_MONITOR_REPEAT: 2,
  DVKT_CHEST_DRAIN_REPEAT: 2,
  DVKT_BIOPSY_WITHOUT_PATHOLOGY: 2,
  DVKT_CATHETER_IN_SURGERY: 2,
  DVKT_CESAREAN_DRESSING_OVER_3: 2,
  PTTT_ENDODONTIC_NO_XRAY: 2,
  CDHA_US_AFTER_DELIVERY: 2,
  CDHA_CT_CONTRAST_WITHOUT_DRUG: 2,
  CDHA_INTERVAL_DEXA_2Y: 2,
  CDHA_INTERVAL_ECG_90D_CHRONIC: 2,
  CDHA_INTERVAL_PET_CT_1Y: 2,
  CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D: 2,
  ENDOSCOPY_DIAG_WITH_INTERVENTION: 2,
  SINUS_SURGERY_WITH_NASAL_POLYP: 2,
  ENT_ENDOSCOPY_WITH_EAR_WAX: 2,
  THYROID_US_WITH_NECK_US: 2,
  HD_WITH_HDF_SAME_DAY: 2,
  HD_AND_HDF_SAME_MONTH: 2,
  DENGUE_NS1_AND_ANTIBODY: 2,
};
