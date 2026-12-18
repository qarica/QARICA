/**
 * Ánh xạ chuyên đề giám định (đang MISSING_RULE ở topic-semantic-matrix) → cách xử lý trong QARICA. Nguồn điều kiện: cột "Cách bắt" của ma trận (đọc từ file chuyên đề); KHÔNG phải xác minh văn bản gốc.
 *  - IMPLEMENTED : đã có quy tắc chạy (rules ≠ rỗng) — cảnh báo cần đối chiếu; chưa nghiệm thu thanh toán.
 *  - PARTIAL     : quy tắc sàng lọc một phần điều kiện (ghi rõ phần còn thiếu).
 *  - CONFIG_ICD  : thi hành bằng ICD_MISSING/ICD_MISMATCH/ICD_CONTRAINDICATED khi tổ chức nạp danh mục dịch vụ–ICD; chưa nạp → REFERENCE_MISSING (không PASS).
 *  - CONFIG_EXCLUSION / CONFIG_LIMIT : thi hành bằng NOT_CONCURRENT / LIMIT_EXCEEDED khi tổ chức cấu hình cặp loại trừ / giới hạn.
 *  - NEEDS_REFERENCE : cần danh mục/văn bản chưa có trong repo (`need` nêu chính xác dữ liệu cần); KHÔNG có quy tắc hình thức.
 */
export type TopicStatus = "IMPLEMENTED" | "PARTIAL" | "CONFIG_ICD" | "CONFIG_EXCLUSION" | "CONFIG_LIMIT" | "NEEDS_REFERENCE";
export type TopicMapEntry = { topic: string; status: TopicStatus; rules: string[]; note: string; need?: string };
const ICD = ["ICD_MISSING", "ICD_MISMATCH", "ICD_CONTRAINDICATED"];
export const TOPIC_RULE_MAP: TopicMapEntry[] = [
  { topic: "3.6", status: "PARTIAL", rules: ["DVKT_REHAB_DAILY"], note: "Sàng lọc số kỹ thuật PHCN khác nhau trong ngày; chưa phân nhóm vận động/hoạt động/ngôn ngữ/vật lý.", need: "Bảng mã DVKT PHCN → nhóm (Mục 18 Danh mục 2 TT 50/2017) do tổ chức nạp" },
  { topic: "3.7", status: "PARTIAL", rules: ["DVKT_REHAB_DAILY"], note: "Cùng DVKT_REHAB_DAILY; liệu trình theo ca chưa có dữ liệu.", need: "Định mức liệu trình theo mã DVKT PHCN" },
  { topic: "3.101", status: "PARTIAL", rules: ["DVKT_REHAB_DAILY"], note: "Cùng DVKT_REHAB_DAILY; giới hạn từng nhóm cần bảng nhóm.", need: "Bảng mã DVKT vật lý trị liệu → nhóm" },
  { topic: "3.8", status: "CONFIG_ICD", rules: ICD, note: "DVKT PHCN không chỉ định với thoái hóa cột sống: nạp DENY ICD (M47, M54...) theo mã DVKT." },
  { topic: "3.9", status: "CONFIG_ICD", rules: ICD, note: "Vận động trị liệu hô hấp theo ICD bệnh hô hấp." },
  { topic: "3.10", status: "CONFIG_EXCLUSION", rules: ["NOT_CONCURRENT"], note: "Nhóm PHCN nhiệt không thanh toán cùng ngày: nạp cặp loại trừ." },
  { topic: "3.11", status: "CONFIG_ICD", rules: ICD, note: "Chống chỉ định PHCN/Đông y theo ICD." },
  { topic: "3.13", status: "NEEDS_REFERENCE", rules: [], note: "DVKT chỉ ngoại trú không thực hiện cho nội trú.", need: "Danh mục mã DVKT chỉ thanh toán ngoại trú" },
  { topic: "3.18", status: "NEEDS_REFERENCE", rules: [], note: "Thở máy/oxy so với số ngày điều trị.", need: "Đơn vị tính chuẩn (ngày/giờ) của dịch vụ thở máy/oxy theo mã và văn bản quy định" },
  { topic: "3.22", status: "NEEDS_REFERENCE", rules: [], note: "Siêu âm cùng DVKT điện quang can thiệp (QĐ 25/QĐ-BYT quy trình 145–159).", need: "Danh mục mã/tên DVKT điện quang can thiệp theo quy trình 145–159" },
  { topic: "3.27", status: "NEEDS_REFERENCE", rules: [], note: "Đối chiếu IVUS/FFR với dịch vụ can thiệp tim mạch cùng ca; chưa có danh mục mã can thiệp. (v2.1: đã xoá quy tắc sàng lọc cũ)", need: "Danh mục mã can thiệp tim mạch" },
  { topic: "3.31", status: "CONFIG_LIMIT", rules: ["LIMIT_EXCEEDED", "DUPLICATE_ITEM"], note: "Thừa DVKT ngoại trú: cấu hình giới hạn 1 lần/ngày theo mã." },
  { topic: "3.37", status: "NEEDS_REFERENCE", rules: [], note: "Số lần truyền hóa chất so với số ngày có thuốc hóa chất.", need: "Danh mục thuốc hóa chất (hoạt chất) và mã dịch vụ truyền hóa chất" },
  { topic: "3.43", status: "NEEDS_REFERENCE", rules: [], note: "Giờ thở máy so với thời gian vào–ra.", need: "Đơn vị tính thở máy theo mã (giờ/ngày) và quy định làm tròn" },
  { topic: "3.44", status: "IMPLEMENTED", rules: ["DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE"], note: "Mã 03.2793.1169 / 12.0368.1169 ở nội trú; tiền null (thiếu bảng giá TT 22/2023 PL3 STT 1181/1182)." },
  { topic: "3.48", status: "CONFIG_ICD", rules: ICD, note: "Chỉ định nội soi TQ-DD-TT theo ICD (QĐ 5643)." },
  { topic: "3.57", status: "CONFIG_ICD", rules: ICD, note: "Lấy nút biểu bì ống tai theo ICD (H61.2)." },
  { topic: "3.58", status: "CONFIG_ICD", rules: ICD, note: "Nội soi TMH theo ICD (QĐ 5643/2015).", need: "Danh mục ICD chỉ định theo QĐ 5643 do tổ chức nạp" },
  { topic: "3.74", status: "IMPLEMENTED", rules: ["DVKT_BURN_BATH_OVER_CASE_CAP"], note: "Tắm bỏng ≤1 lần/đợt; tiền null (chưa xác minh văn bản)." },
  { topic: "3.78", status: "PARTIAL", rules: ["DVKT_SWALLOW_VISIT_COUNT"], note: "Đối chiếu số lần (v2.1 đã xoá quy tắc đối chiếu R13); chưa có giới hạn/ngoại lệ gốc.", need: "Văn bản quy định số lần tập nuốt" },
  { topic: "3.79", status: "IMPLEMENTED", rules: ["DVKT_WHIRLPOOL_OVER_CASE_CAP"], note: "Bồn xoáy/bể sục ≤5 lần/lượt KCB; tiền null." },
  { topic: "3.84", status: "NEEDS_REFERENCE", rules: [], note: "Đối chiếu đặt ống NKQ hai nòng cùng ca. (v2.1: đã xoá quy tắc sàng lọc cũ)", need: "Mã DVKT đặt ống NKQ hai nòng trong danh mục kỹ thuật (hiện nhận diện theo tên)" },
  { topic: "3.86", status: "CONFIG_ICD", rules: ICD, note: "Sóng cao tần theo ICD rối loạn nhịp (I47–I49)." },
  { topic: "3.88", status: "NEEDS_REFERENCE", rules: [], note: "Đối chiếu G47.3. (v2.1: đã xoá quy tắc sàng lọc cũ)", need: "Văn bản chỉ định đo đa ký hô hấp (ngoài G47.3)" },
  { topic: "3.91", status: "IMPLEMENTED", rules: ["DVKT_JOINT_INJECTION_OVER_CASE_CAP"], note: "Tiêm khớp/gân/điểm bám gân ≤3/đợt; chưa phủ 'cân', 'cạnh cột sống', 'ngoài màng cứng'; tiền null." },
  { topic: "3.93", status: "CONFIG_ICD", rules: ICD, note: "Botulinum bàng quang theo ICD." },
  { topic: "3.97", status: "CONFIG_ICD", rules: ICD, note: "Chống chỉ định PHCN theo QĐ 3553/QĐ-BYT.", need: "Danh mục ICD chống chỉ định QĐ 3553" },
  { topic: "4.2", status: "CONFIG_ICD", rules: ICD, note: "Bơm thông lệ đạo theo ICD." },
  { topic: "4.5", status: "CONFIG_ICD", rules: ICD, note: "Viêm phúc mạc ruột thừa theo ICD K35.x." },
  { topic: "4.6", status: "CONFIG_ICD", rules: ICD, note: "Tạo thông động-tĩnh mạch theo ICD N18." },
  { topic: "4.8", status: "CONFIG_ICD", rules: ICD, note: "Máy kéo giãn cột sống: chống chỉ định ICD." },
  { topic: "5.30", status: "CONFIG_ICD", rules: ICD, note: "CT ổ bụng theo ICD." },
  { topic: "5.33", status: "CONFIG_ICD", rules: ICD, note: "CT sọ não không cản quang theo ICD." },
  { topic: "6.31", status: "CONFIG_ICD", rules: ICD, note: "CK theo ICD." },
  { topic: "6.36", status: "CONFIG_ICD", rules: ICD, note: "Bilirubin theo ICD." },
  { topic: "6.42", status: "CONFIG_LIMIT", rules: ["LIMIT_EXCEEDED", "DUPLICATE_ITEM"], note: "Thừa xét nghiệm ngoại trú: giới hạn theo mã do tổ chức cấu hình." },
  { topic: "6.43", status: "NEEDS_REFERENCE", rules: [], note: "Số lượng giải phẫu bệnh theo mẫu/cơ quan.", need: "Quy định số mẫu/cơ quan và mã dịch vụ giải phẫu bệnh" },
  { topic: "6.48", status: "NEEDS_REFERENCE", rules: [], note: "Kháng thể kháng dsDNA và kháng nhân tính trùng.", need: "Văn bản nêu cặp nào không thanh toán đồng thời" },
  { topic: "6.57", status: "CONFIG_ICD", rules: ICD, note: "Gen BRAF theo ICD ung thư." },
  { topic: "6.58", status: "CONFIG_ICD", rules: ICD, note: "Gen EGFR theo ICD ung thư phổi." },
  { topic: "6.59", status: "CONFIG_ICD", rules: ICD, note: "Gen KRAS theo ICD ung thư đại trực tràng." },
  { topic: "6.68", status: "IMPLEMENTED", rules: ["LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE"], note: "Cartridge cùng ngày XN Xpert (nhận diện theo tên). Văn bản gốc chưa đối chiếu; trường hợp cartridge viện trợ cần đối chiếu nguồn cấp." },
  { topic: "6.76", status: "NEEDS_REFERENCE", rules: [], note: "H. pylori Ab (máu) không thanh toán.", need: "Văn bản quy định phiên bản tương đương/giá thanh toán; nhận diện theo tên chưa đủ chắc chắn" },
  { topic: "7.70", status: "NEEDS_REFERENCE", rules: [], note: "Thuốc cản quang thanh toán riêng chỉ khi DVKT cho phép.", need: "Cờ 'chưa bao gồm thuốc cản quang' theo mã DVKT (TT 22/2023)" },
  { topic: "7.72", status: "NEEDS_REFERENCE", rules: [], note: "Tenofovir alafenamide ngoài danh mục TT 20/2022.", need: "Danh mục thuốc TT 20/2022 (hoạt chất + điều kiện thanh toán) do tổ chức nạp" },
  { topic: "8.1", status: "NEEDS_REFERENCE", rules: [], note: "VTYT tiêm truyền khi không có thuốc tiêm cùng ngày/khoa (nguồn: 'chạy lại từ Q2/2024').", need: "Phân loại thuốc tiêm theo đường dùng/dạng bào chế (cột đường dùng QĐ 3556 chưa có trong dữ liệu nhập)" },
  { topic: "9.25", status: "NEEDS_REFERENCE", rules: [], note: "Thuốc chỉ định trước kết quả CLS.", need: "Tiêu chí loại trừ (cấp cứu, thuốc không phụ thuộc kết quả) từ văn bản" },
  { topic: "9.27", status: "NEEDS_REFERENCE", rules: [], note: "Một người bệnh nhiều DVKT cùng lúc bởi nhiều NVYT.", need: "Ngưỡng/ngoại lệ (phẫu thuật có kíp) từ văn bản; ADMIN_STAFF_SAME_TIME_MULTI_PATIENT là chiều khác" },
  { topic: "9.46", status: "NEEDS_REFERENCE", rules: [], note: "YHCT số lượng không phù hợp ngày vào–ra.", need: "Quy định số lượng tối đa/ngày theo mã dịch vụ YHCT" },
];
