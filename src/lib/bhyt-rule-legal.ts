import { EXT_LEGAL } from "./bhyt-rule-ext-all";
/**
 * Căn cứ pháp lý ĐÃ ĐỐI CHIẾU VĂN BẢN GỐC cho từng quy tắc (nguồn của Rule Master). Chỉ ghi quy tắc mà văn bản gốc (và điều/khoản/phụ lục) đã được đọc trực tiếp.
 * Quy tắc không có trong bảng này = CHƯA xác minh pháp lý (không có nghĩa là sai). Phân loại: LAW = quy định pháp luật; DATA_STANDARD = chuẩn dữ liệu của Bộ Y tế;
 * GUIDANCE = hướng dẫn giám định/công văn; CONFIG = cấu hình cơ sở; BUSINESS = suy đoán nghiệp vụ.
 */
export type LegalBasis = {
  kind: "LAW" | "DATA_STANDARD" | "GUIDANCE" | "CONFIG" | "BUSINESS";
  /** ORIGINAL_READ = đã đọc văn bản gốc và điều khoản; PARTIAL = chỉ phần điều khoản được đọc, văn bản dẫn chiếu chưa đọc. */
  verification: "ORIGINAL_READ" | "PARTIAL";
  source: string;
  clause: string;
  effective_from: string;
  note?: string;
};
const TT39 = "TT 39/2024/TT-BYT (sửa đổi, bổ sung TT 35/2016/TT-BYT)";
const QD3556 = "QĐ 3556/QĐ-BYT ngày 18/11/2026 (sửa QĐ 3176, 4750, 130) – bảng chuẩn dữ liệu đầu ra";
const TT20 = "TT 20/2022/TT-BYT (danh mục thuốc BHYT)";
const QD1804 = "QĐ 1804/QĐ-BYT ngày 19/6/2026";
const RULE_LEGAL_BASE: Record<string, LegalBasis[]> = {
  DVKT_COMPLEX_RF_RECORD: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 7 (trang 32)", effective_from: "2025-01-01", note: "Nhịp nhanh nhĩ, cuồng nhĩ, nhịp nhanh thất hoặc rối loạn nhịp khác đã điều trị bằng sóng cao tần thông thường thất bại. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  DVKT_BLADDER_RECORD: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT", clause: "Danh mục 2, mục 41", effective_from: "2025-01-01", note: "Đã đọc mục trong văn bản hợp nhất. Chưa đủ dữ liệu tự xác định toàn bộ điều kiện, ngoại lệ và thời kỳ áp dụng cho từng hồ sơ." }],
  DVKT_BURN_BATH_OVER_CASE_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 16 (trang 34; trước đây ghi nhầm Danh mục 1 mục 2)", effective_from: "2025-01-01", note: "Tắm điều trị bỏng: (1) trẻ em diện tích bỏng ≥10% ở ≥2 vùng; người lớn ≥20% ở ≥3 vùng; (2) vết bỏng ô nhiễm 1 lần/đợt; vết bỏng nhiễm khuẩn nặng tối đa 2 lần/tuần. Engine chỉ đếm >1 lần/ca → cảnh báo đối chiếu (không kiểm diện tích/số vùng/nhiễm khuẩn/tuần); không gắn tiền. Đọc trực tiếp ảnh trang bản gốc 17/12/2026." }],
  DVKT_WHIRLPOOL_OVER_CASE_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 40 (trang 38)", effective_from: "2025-01-01", note: "Tối đa 5 lần/lượt KCB đối với Hội chứng Sudeck hoặc mỏm cụt đau; engine chỉ phát hiện vượt 5 lần/lượt, không kiểm điều kiện bệnh (không có dữ liệu chẩn đoán) nên chỉ cảnh báo đối chiếu. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  LAB_NEED_PICCO_NO_SHOCK: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 1 (trang 31)", effective_from: "2025-01-01", note: "PiCCO: bệnh nhân có tình trạng sốc, không đáp ứng với truyền dịch. Engine chỉ kiểm có mã SỐC (R57, R65.2, T78.2, T79.4, T81.1, O75.1; không coi A40/A41 hay R65.1 là sốc; ICD là chỉ báo của QARICA, chưa đối chiếu danh mục ICD Việt Nam 4 ký tự); điều kiện “không đáp ứng truyền dịch” cần hồ sơ bệnh án. Đọc trực tiếp ảnh trang bản gốc 17/12/2026." }],
  LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 3 (trang 31)", effective_from: "2025-01-01", note: "Lọc máu hấp phụ resin: a) ngộ độc paraquat, theophyllin, carbamazepin, diquat…; b) ngộ độc valproic acid, disopyramide, meprobamate, phenytoin, phenobarbital, nấm độc, mật cá, nọc độc…; c) ngộ độc nặng khi điều trị nội khoa thất bại hoặc nguy cơ kéo dài. Engine chỉ kiểm có ICD ngộ độc T36–T65; chất độc cụ thể và mức độ cần hồ sơ. Đọc trực tiếp ảnh trang bản gốc 17/12/2026." }],
  DVKT_HDF_ONLINE_FREQUENCY: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 4 (trang 32)", effective_from: "2025-01-01", note: "Thẩm tách siêu lọc máu HDF online: a) người bệnh lọc máu chu kỳ tối đa 1 lần/1 tháng; b) cường cận giáp thứ phát (PTH ≥ 3 lần, phosphatase kiềm ≥ 8 lần, canxi/phospho tăng không đáp ứng); c) hội chứng Amyloidosis có biến chứng. Engine chỉ kiểm tần suất 1 lần/tháng. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 10 (trang 33)", effective_from: "2025-01-01", note: "Đặt NKQ 2 nòng: a) ho máu hoặc nghi ngờ ho máu một bên phổi; b) chỉ định phẫu thuật vùng lồng ngực; c) chỉ định rửa phổi toàn bộ, nội soi màng phổi. Engine nhận cả ba nhánh (ICD R04.2 hoặc tên dịch vụ cùng ca); “nghi ngờ ho máu” không có ICD nên chỉ cảnh báo. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 11 (trang 33)", effective_from: "2025-01-01", note: "Body Plethysmography: a) Guillain-Barré/nhược cơ/viêm tủy; b) Lupus, xơ cứng bì, viêm khớp dạng thấp có tổn thương phổi kẽ; c) COPD, hen, giãn phế quản, xơ phổi; d) tổn thương phổi do xạ trị/thuốc; đ) trước/sau phẫu thuật ngực, cắt/ghép phổi; e) biến dạng thành ngực, cột sống. Đã bổ sung nhánh d, đ, e (trước đó thiếu, gây cảnh báo sai). Ánh xạ ICD là của QARICA. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  LAB_PROCALCITONIN_OVER_ONCE_PER_DAY: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 1, mục 12 (trang 28)", effective_from: "2025-01-01", note: "Procalcitonin theo dõi đáp ứng điều trị: tối đa 01 lần/24 giờ (sốc nhiễm trùng), 01 lần/48 giờ (nhiễm trùng nặng); không thanh toán nếu đã có bằng chứng hết dấu hiệu chỉ định và PCT ≤ 02 lần giá trị tham chiếu. Engine: > 1 lần/ngày hoặc cách < 24 giờ (theo giờ thực hiện nếu mọi dòng có, nếu không giờ y lệnh); 24–48 giờ chỉ đạt khi có mã sốc nhiễm trùng (R57.2/R65.2), không thì cần đối chiếu; chỉ có ngày ở ngày liền kề → chưa đánh giá được; kết quả được ghi nhận nhưng chưa đánh giá được điều kiện PCT ≤ 2 lần tham chiếu (file không có giá trị tham chiếu); xét theo người bệnh qua mọi hồ sơ (họ cross); dòng thiếu mã người bệnh chỉ xét trong hồ sơ của nó. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  LAB_NEED_BNP_NO_HEART_FAILURE_RENAL: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 1, mục 9 (trang 26)", effective_from: "2025-01-01", note: "Định lượng BNP: suy tim trên người bệnh suy thận → thanh toán giá DVKT BNP; suy tim trên người bệnh không suy thận → thanh toán theo giá DVKT “Định lượng Pro-BNP”. Đây là điều chỉnh mức giá, không phải không thanh toán; engine không tự tính chênh lệch giá. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  DVKT_ORTHOSIS_PER_COURSE_OVER_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 20 đến 24 (trang 35–36)", effective_from: "2025-01-01", note: "SWASH (nội trú 01 lần/lượt; ngoại trú 01 lần/đợt, cách tối thiểu 10 ngày), TLSO/LSO (01 lần/đợt, cách tối thiểu 3 tháng <18 tuổi, 6 tháng ≥18 tuổi), WHO và giày/nẹp dị tật bàn chân (cách tối thiểu 10 ngày). Phần khoảng cách giữa các đợt nằm ở họ INTERVAL_; quy tắc này chỉ kiểm tối đa 01 lần trong cùng một ca. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_COGNITIVE_TRAINING_OVER_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 26 (trang 35–36)", effective_from: "2025-01-01", note: "Từ đủ 6 tuổi: tối đa 10 lần/lượt KCB; dưới 6 tuổi: tối đa 15 lần/lượt KCB. Thiếu tuổi: chỉ kết luận khi > 15; 11–15 là chưa đánh giá được. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_ADL_TRAINING_OVER_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 27 (trang 35–36)", effective_from: "2025-01-01", note: "Tối đa 10 lần/đợt điều trị và không quá 02 DVKT ADL/ngày. Engine kiểm cả hai ngưỡng. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_REHAB_HAND_VISIT_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 35 (trang 37)", effective_from: "2025-01-01", note: "01 lần/ngày, tối đa không quá 30 ngày/một lượt KCB (cụm “đợt điều trị” được sửa thành “lượt khám bệnh, chữa bệnh” theo khoản 3 Điều 1 TT 39/2024, chú thích 46). Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_JOINT_INJECTION_OVER_CASE_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 13 (trang 34)", effective_from: "2025-01-01", note: "Mỗi đợt tối đa 3 vị trí, mỗi vị trí tối đa 1 mũi, không quá 3 đợt/12 tháng. Engine kiểm: tổng >3 mũi/ca; cùng vị trí và cùng bên (rút từ TÊN dịch vụ, không đồng nhất với mã) >1 mũi/ca; không xác định được vị trí/bên → chưa đánh giá được. Kiểm không quá 3 đợt/12 tháng theo người bệnh qua các hồ sơ (cửa sổ 12 tháng lịch; một hồ sơ = một đợt, cần xác minh) — chạy ở họ cross; thiếu mã người bệnh/ngày → chưa đánh giá được. Chỉ cảnh báo đối chiếu. Đọc trực tiếp ảnh trang bản gốc 17/12/2026." }],
  DVKT_WHEELCHAIR_TRAINING_OVER_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 25 (trang 35–36)", effective_from: "2025-01-01", note: "Người bệnh liệt tủy sống/liệt nửa người: tối đa 03 lần cho lần đầu sử dụng. Engine đếm số lần trong một ca, không xác định được “lần đầu sử dụng” nên chỉ phát hiện vượt trần 03 lần. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 28 và 29 (trang 35–36)", effective_from: "2025-01-01", note: "HKAFO/KAPHO: tối đa 03 lần cho lần đầu sử dụng. Engine chỉ phát hiện vượt 03 lần trong một ca; không xác định “lần đầu sử dụng”. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 30 đến 34 (trang 36–37)", effective_from: "2025-01-01", note: "AFO, FO, giày/nẹp đái tháo đường, nẹp tư thế sau bỏng: 01 lần cho lần đầu sử dụng. Engine chỉ phát hiện > 01 lần trong một ca; không xác định “lần đầu sử dụng”. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_BRAF_RECORD: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT", clause: "Danh mục 2, mục 97", effective_from: "2025-01-01", note: "BRAF — đối chiếu hồ sơ điều trị đại trực tràng hoặc tuyến giáp. Chưa xác minh đủ hồ sơ và văn bản theo ngày điều trị." }],
  DVKT_EGFR_RECORD: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT", clause: "Danh mục 2, mục 98", effective_from: "2025-01-01", note: "EGFR — đối chiếu hồ sơ ung thư phổi không tế bào nhỏ. Chưa xác minh đủ hồ sơ và văn bản theo ngày điều trị." }],
  DVKT_KRAS_RECORD: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT", clause: "Danh mục 2, mục 99", effective_from: "2025-01-01", note: "KRAS — đối chiếu hồ sơ điều trị ung thư đại trực tràng. Chưa xác minh đủ hồ sơ và văn bản theo ngày điều trị." }],
  DVKT_BIOPSY_GUIDANCE: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT", clause: "Điều 4 khoản 4 điểm a", effective_from: "2025-01-01", note: "Cần cùng quy trình và chi phí đã nằm trong giá dịch vụ khác. Chưa đủ dữ liệu xác nhận hai điều kiện." }],
  DVKT_REHAB_DAILY: [
    { kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT và phụ lục TT 39/2024/TT-BYT trang 13", clause: "Danh mục 2, mục 18", effective_from: "2025-01-01", note: "Đã đối chiếu trực tiếp cả ba ngưỡng tổng 6, vật lý trị liệu 4, khác 3 theo ngày. Đếm mã khác nhau để sàng lọc, chưa xác minh ngoại lệ và cách xử lý lặp." },
    { kind: "LAW", verification: "ORIGINAL_READ", source: "TT 25/2026/TT-BYT", clause: "Điều 3 khoản 1 và Điều 6 khoản 2", effective_from: "2026-07-01", note: "Phụ lục 01 TT 23/2024 áp dụng đến hết 31/12/2027. Chỉ xác minh kỳ danh mục." },
  ],
  DVKT_SWALLOW_VISIT_COUNT: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 39 (trang 38)", effective_from: "2025-01-01", note: "Tối đa không quá 05 lần/lượt KCB cho người bệnh rối loạn nuốt; mục sửa bởi TT 39/2024 hiệu lực 01/01/2025 (chú thích 49). Engine chỉ đếm số lần, không kiểm chẩn đoán rối loạn nuốt. Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp)." }],
  DVKT_SWALLOW_SUPPORT: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT, hợp nhất TT 35/2016/TT-BYT và các sửa đổi", clause: "Danh mục 2, mục 39", effective_from: "2025-01-01", note: "Đối chiếu bản OCR và bảng điều kiện DVKT của đơn vị. Mốc áp dụng bản hợp nhất trong bộ kiểm tra. Chưa xác minh đủ ngoại lệ, mã dịch vụ và sửa đổi sau đó." }],
  DVKT_CORONARY_SUPPORT: [{ kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT, hợp nhất TT 35/2016/TT-BYT và các sửa đổi", clause: "Danh mục 2, mục 51", effective_from: "2025-01-01", note: "Đối chiếu bản OCR và bảng điều kiện DVKT của đơn vị. Mốc áp dụng bản hợp nhất trong bộ kiểm tra. Chưa xác minh đủ ngoại lệ, mã dịch vụ và sửa đổi sau đó." }],
  DVKT_SLEEP_SUPPORT: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 9 (trang 32)", effective_from: "2025-01-01", note: "Đo đa ký hô hấp: để chẩn đoán hội chứng ngừng thở khi ngủ; mục sửa bởi TT 39/2024 (chú thích 33). Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  DVKT_LUNG_SUPPORT: [{ kind: "LAW", verification: "ORIGINAL_READ", source: "17/VBHN-BYT (hợp nhất TT 35/2016, 50/2017, 13/2020, 39/2024) — https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf", clause: "Danh mục 2, mục 5 (trang 32)", effective_from: "2025-01-01", note: "Thở máy xâm nhập hai phổi độc lập: người bệnh đã được đặt ống nội khí quản hai nòng (không phải điều kiện ho máu — điều kiện ho máu thuộc mục 10). Đọc trực tiếp ảnh trang bản gốc 17/12/2026 (không dựa OCR hay bảng tổng hợp thứ cấp). Thiếu dữ liệu chỉ định lâm sàng → chỉ cảnh báo đối chiếu, không gắn tiền." }],
  BED_MULTI_DEPT_DAY_OVER: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT39, clause: "Điều 4c khoản 2 (2 khoa trong ngày: mỗi khoa ½ ngày; ≥ 3 khoa: trung bình giá khoa cao nhất và thấp nhất có thời gian > 04 giờ)", effective_from: "2025-01-01" },
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 3, trường TYLE_TT_DV (khoa cao nhất và thấp nhất: số lượng 0,5, tỷ lệ 100; khoa khác: số lượng 0)", effective_from: "2026-11-18", note: "Điều 3 QĐ: có hiệu lực từ ngày ký" },
  ],
  BED_SURGICAL_PRICE_OVER_10_DAYS: [
    { kind: "LAW", verification: "PARTIAL", source: TT39, clause: "Điều 4c khoản 3 (giá giường ngoại khoa, bỏng tối đa 10 ngày sau phẫu thuật, kể cả khi chuyển khoa nội hoặc chuyển cơ sở; từ ngày thứ 11 áp giá giường nội khoa)", effective_from: "2025-01-01", note: "Điều khoản đã đọc bản gốc. PARTIAL vì (1) cách đếm ngày thứ 11 không được nêu rõ (quy tắc chỉ báo từ ngày mổ + 11), (2) nhận diện phẫu thuật dựa MA_NHOM = 8 (PL3 QĐ 5937 chưa đối chiếu bản gốc), (3) ca chuyển viện không có dòng phẫu thuật nên không kết luận." },
  ],
  BED_SURGICAL_PRICE_BEFORE_SURGERY: [
    { kind: "LAW", verification: "PARTIAL", source: TT39, clause: "Điều 4c khoản 14 (đã có chỉ định phẫu thuật nhưng chưa đủ điều kiện mổ, phải điều trị trước: trong thời gian điều trị áp dụng giá ngày giường nội khoa)", effective_from: "2025-01-01", note: "Điều khoản đã đọc bản gốc. PARTIAL: (1) nhận diện phẫu thuật bằng MA_NHOM = 8 (PL3 QĐ 5937 chưa đối chiếu bản gốc), (2) không phân biệt được ca mổ trước đó ở cơ sở khác, (3) không tính tiền vì chưa có giá giường nội khoa của cơ sở." },
  ],
  BED_SURGICAL_PRICE_NO_PROCEDURE: [
    { kind: "LAW", verification: "PARTIAL", source: TT39, clause: "Điều 4c khoản 3 (giá ngày giường ngoại khoa áp dụng cho người bệnh sau phẫu thuật; kể cả chuyển cơ sở khác)", effective_from: "2025-01-01", note: "PARTIAL: văn bản không nêu trực tiếp việc cấm giá ngoại khoa khi không phẫu thuật; đây là suy luận từ điều kiện áp dụng của khoản 3. Ngoại lệ mổ ở cơ sở khác rồi chuyển đến được nêu trong mô tả. Cần ý kiến chuyên môn trước khi dùng làm căn cứ giảm trừ." },
  ],
  BED_FOLDING_FULL_PRICE: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT39, clause: "Điều 4c khoản 13 (băng ca, giường gấp: 50% giá ngày giường theo từng loại chuyên khoa)", effective_from: "2025-01-01" },
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 3, TYLE_TT_DV (01 người/băng ca – giường gấp: ghi 50); MA_GIUONG chuẩn cũ: ký tự K = băng ca, giường gấp", effective_from: "2026-11-18", note: "Theo chuẩn 3556 băng ca không nhận diện bằng mã giường" },
  ],
  BED_SHORT_STAY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT39, clause: "Điều 4c khoản 1 điểm c, d (> 04 giờ đến < 24 giờ: 01 ngày; ≤ 04 giờ: không tính ngày giường nội trú)", effective_from: "2025-01-01" },
  ],
  BED_STATISTICAL_EXCESS: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT39, clause: "Điều 4c khoản 1 điểm a, b (ngày ra − ngày vào + 1 khi tử vong/nặng xin về/chuyển tuyến; còn lại ngày ra − ngày vào)", effective_from: "2025-01-01" },
  ],
  BED_SHARED_UNDERPAID_RATIO: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: TT39, clause: "Điều 4c khoản 4 điểm b (2 người/giường: ½ giá; từ 3 người: ⅓ giá)", effective_from: "2025-01-01" },
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 3, TYLE_TT_DV (ghép 2: số lượng 0,5, tỷ lệ 50; ghép ≥ 3: tỷ lệ 33)", effective_from: "2026-11-18", note: "Bản gốc ghi số lượng 0,33, bản đính chính ghi 0,5 với tỷ lệ 33 — hai bản mâu thuẫn; hệ thống chỉ so TỶ LỆ, không suy số lượng" },
    { kind: "GUIDANCE", verification: "PARTIAL", source: "CV 644/TTKS-NV, chuyên đề KT251", clause: "Điều kiện 'trùng > 4 giờ' và công thức tiền kiểm tra", effective_from: "", note: "CHƯA tìm được bản gốc; ngưỡng 4 giờ có căn cứ độc lập ở TT 39/2024 nhưng 'nằm ghép trùng > 4 giờ' là diễn giải của hướng dẫn giám định" },
  ],
  BED_OVER_CAPACITY: [
    { kind: "LAW", verification: "PARTIAL", source: TT39, clause: "Điều 4c khoản 4 điểm c (thay đổi quy mô giường bệnh theo khoản 3 Điều 67 NĐ 96/2023/NĐ-CP; giường vượt thanh toán theo giá được phê duyệt)", effective_from: "2025-01-01", note: "NĐ 96/2023 chưa đọc bản gốc; số giường thực kê là cấu hình của cơ sở (Mẫu 01), không phải quy định" },
  ],
  DQ_TREAT_DAYS_MISMATCH: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, trường SO_NGAY_DTRI (hai bản diễn giải chồng nhau: chuẩn 3176/4750 theo từng loại KCB; chuẩn 3556 thay toàn bộ: ngày ra − ngày vào + 1, 02/08 = số ngày có DVKT, 05/07 = số ngày dùng thuốc dài nhất, 09 = 0)", effective_from: "2026-11-18", note: "Hệ thống chọn bản theo tham số xml_standard; chuẩn nào cổng giám định đang áp dụng là cấu hình, không suy" },
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD1804, clause: "Phụ lục 01 (16 mã MA_LOAI_KCB)", effective_from: "2026-06-19", note: "Thực hiện chậm nhất từ 01/8/2026" },
  ],
  DQ_ZERO_TREAT_DAYS: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, SO_NGAY_DTRI (như DQ_TREAT_DAYS_MISMATCH)", effective_from: "2026-11-18" },
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD1804, clause: "Phụ lục 01", effective_from: "2026-06-19" },
  ],
  XML_BED_CODE_FORMAT: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 3, trường MA_GIUONG (chuẩn cũ H/T/C/K + 3 số, nhiều giường cách ';'; chuẩn mới X.Y.ZZZ[.MAKHOA], X ∈ {H,T}, Y ∈ {1..4})", effective_from: "2026-11-18" },
  ],
  EXAM_PICKUP_ONLY: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD1804, clause: "Phụ lục 01, mã 07 (nhận thuốc theo hẹn – không thuộc trường hợp người bệnh đi khám bệnh, chữa bệnh)", effective_from: "2026-06-19" },
    { kind: "GUIDANCE", verification: "PARTIAL", source: "Sổ tay chuyên đề giám định BHYT (bảng tổng hợp, không rõ đơn vị lập)", clause: "Trang KHÁM, mục 15: tiền khám ở người bệnh lĩnh thuốc theo hẹn (không khám bệnh), dẫn QĐ 824/QĐ-BYT ngày 15/02/2023 (mã loại KCB 7)", effective_from: "2023-02-15", note: "Cách BHXH thường giám định; khi giải trình cần dẫn văn bản gốc còn hiệu lực." },
  ],
  // --- Đối chiếu ngày 13/12/2026: TT 20/2022/TT-BYT (bản OCR từ Drive, thứ tự cột nhiễu) và TT 24/2025/TT-BYT (đọc đầy đủ). Danh sách ICD cho phép là ánh xạ của QARICA → PARTIAL. ---
  DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: TT20, clause: "Phụ lục I, Zoledronic acid: ung thư di căn xương (BV hạng ĐB/I/II); loãng xương tại BV Lão khoa TW và khoa cơ xương khớp BV hạng ĐB/I", effective_from: "2022-12-01", note: "Bản OCR; ánh xạ ICD là của QARICA." },
  ],
  DRUG_INDIC_RITUXIMAB_NOT_NHL: [
    { kind: "LAW", verification: "PARTIAL", source: TT20, clause: "Phụ lục I, Rituximab: u lympho không Hodgkin tế bào B có CD20 dương tính", effective_from: "2022-12-01", note: "Bản OCR; chưa kiểm tra điều kiện CD20 từ dữ liệu HIS." },
  ],
  DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: TT20, clause: "Phụ lục I, Glutathion (tiêm): sau xạ trị, điều trị ung thư bằng cisplatin/carboplatin; thanh toán 50%", effective_from: "2022-12-01", note: "Tỷ lệ 50% chưa được mô hình hóa." },
  ],
  DRUG_INDIC_MYCOPHENOLATE_NOT_TRANSPLANT: [
    { kind: "LAW", verification: "PARTIAL", source: TT20, clause: "Phụ lục I, Mycophenolat: theo HDSD/hướng dẫn chẩn đoán điều trị; ghép tạng; viêm thận lupus và hội chứng thận hư không đáp ứng/kháng/không dung nạp corticoid", effective_from: "2022-12-01", note: "Cơ sở 'theo HDSD' không kiểm tra được bằng ICD → chỉ cảnh báo cần đối chiếu." },
  ],
  DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: TT20, clause: "Phụ lục I, Tacrolimus (uống/tiêm): như Mycophenolat; dạng dùng ngoài là mục riêng", effective_from: "2022-12-01", note: "Bản OCR; dạng dùng ngoài được loại khỏi quy tắc." },
  ],
  DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: TT20, clause: "Phụ lục I, Globulin miễn dịch: ITP kháng corticoid, Guillain-Barré, Kawasaki, suy giảm miễn dịch, tay-chân-miệng nặng, MIS-C; thanh toán 30%", effective_from: "2022-12-01", note: "VBHN 15 STT 810 (ảnh trang gốc, trang 56–57) không nêu tỷ lệ 30% trong phần ghi chú đã đọc; không áp tỷ lệ này. Đã bổ sung nhóm ICD hội chứng giảm tiểu cầu/huyết khối sau vaccine COVID-19 (U12, T88.1 — ánh xạ QARICA)." },
  ],
  VTYT_TOTAL_OVER_45_SALARY: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Điều 1 khoản 3a: trần 45 tháng lương cơ sở/lần sử dụng DVKT; không áp cho thiết bị có mức thanh toán tại cột 5 Phụ lục 01 TT 04/2017; nhân theo mức hưởng", effective_from: "2025-09-01", note: "HIS không liên kết VTYT→DVKT và không có cột 5 PL01 → chỉ cảnh báo, không quy ra tiền." },
  ],
  VTYT_IOL_OVER_PRICE_CAP: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Mức thanh toán tối đa thủy tinh thể nhân tạo 3.000.000 đ", effective_from: "2025-09-01", note: "Chưa đối chiếu điều kiện áp dụng theo mức hưởng/loại IOL trên dữ liệu HIS." },
  ],
  VTYT_PL01_OVER_PAY_CAP: [
    { kind: "LAW", verification: "PARTIAL", source: "14/VBHN-BYT (TT 04/2017/TT-BYT, hợp nhất 19/8/2025)", clause: "Phụ lục 01 cột 5 STT 143–151 (stent: 20/36/20/20/30/260/280/220/70 triệu), 158 (khớp háng toàn phần 45, bán phần 35, gối 45, vai 35), 214 (máy tạo nhịp 42/70/240/260), 279 (xi măng 40, TT 24/2025), 174a (kích thích não sâu 240, TT 24/2025); Điều 4 khoản 1: người bệnh chi trả phần chênh giá mua và mức thanh toán", effective_from: "2017-06-01", note: "Đã đọc bản gốc PDF (có lớp chữ) và đối chiếu logic: chỉ báo khi số quỹ thanh toán/đơn giá BHYT trên mỗi đơn vị vượt mức; giá bệnh viện vượt mức KHÔNG bị báo. Nhận diện loại stent theo tên dịch vụ; mức stent thứ 2 trở đi do VTYT_STENT_MULTI_PAYMENT. Đã đối chiếu ảnh trang 30 PDF (STT 146–151); STT 143–145 theo lớp chữ sạch của PDF. STT 150 (flow diverter 220 triệu) còn điều kiện lâm sàng (phình động mạch não) chưa kiểm được → chỉ kiểm mức." },
  ],
  VTYT_STENT_MULTI_PAYMENT: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Stent phủ thuốc mạch vành: thứ 2 = ½ giá mua ≤ 18.000.000 đ; thứ 3–4 = ⅓ ≤ 12.000.000 đ; thứ 5 không thanh toán", effective_from: "2025-09-01", note: "Nhận diện stent theo tên dịch vụ." },
  ],
  LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Điều 1 khoản 6 điểm b, STT 88a (N04.01.031): thanh toán trong trường hợp người bệnh tiên lượng thở máy trên 48 giờ", effective_from: "2025-09-01", note: "Đã đọc bản gốc và đối chiếu điều kiện thực thi: tiên lượng thở máy là nhận định lâm sàng, dữ liệu nhập chỉ cho biết có/không có dịch vụ thở máy → chỉ cảnh báo đối chiếu. Phiên bản: ra viện nội trú từ 01/9/2025 (Điều 3 khoản 2 chuyển tiếp)." },
  ],
  LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Điều 1 khoản 6 điểm b, STT 97a (N04.02.041): thanh toán trong trường hợp phẫu thuật sọ não", effective_from: "2025-09-01", note: "Đối chiếu theo tên dịch vụ phẫu thuật sọ não; không phân biệt được loại bộ dẫn lưu khác nếu cùng tên → chỉ cảnh báo, cần đối chiếu mã VTYT với Phụ lục 01." },
  ],
  LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Điều 1 khoản 6 điểm b, STT 174a (N06.06.090): thanh toán khi thực hiện DVKT phẫu thuật đặt điện cực sâu điều trị Parkinson; mức 240.000.000 đồng", effective_from: "2025-09-01", note: "Chưa tính tiền; chưa đối chiếu mức 240 triệu với giá mua vào trong dữ liệu." },
  ],
  LAB_NEED_HLA_TYPING_NO_TRANSPLANT: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 17/VBHN-BYT (TT 39/2024)", clause: "Danh mục 2, STT 172–173: định type HLA khi có chỉ định ghép tế bào gốc tạo máu đồng loài/ghép tạng, hoặc cho đơn vị tế bào gốc/tạng ghép cho người bệnh", effective_from: "2025-01-01", note: "Văn bản gốc đọc qua OCR (nhiễu). Chỉ định ghép nằm trong hồ sơ nên quy tắc chỉ đối chiếu, không tính tiền." },
  ],
  LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 17/VBHN-BYT (TT 39/2024)", clause: "Danh mục 2: CD25 hòa tan — hội chứng thực bào tế bào máu, tăng hoạt tính lympho T, sau ghép tế bào gốc tạo máu", effective_from: "2025-01-01", note: "Ánh xạ ICD D76.1–D76.3/Z94 do QARICA suy ra, cần xác nhận; chưa tính tiền." },
  ],
  LAB_NEED_C_DIFFICILE_NO_DIARRHEA: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 17/VBHN-BYT (TT 39/2024)", clause: "Danh mục 2: Clostridium — tiêu chảy nghi nhiễm C. difficile sau điều trị kháng sinh", effective_from: "2025-01-01", note: "Không kiểm được yếu tố 'sau kháng sinh' từ dữ liệu; chưa tính tiền." },
  ],
  LAB_NEED_COLONY_CULTURE_NO_DX: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 17/VBHN-BYT (TT 39/2024)", clause: "Danh mục 2: nuôi cấy cụm tế bào gốc — ghép tự thân; suy tủy xương; bạch cầu mạn dòng tủy", effective_from: "2025-01-01", note: "Ánh xạ ICD D61/C92.1 do QARICA suy ra, cần xác nhận; chưa tính tiền." },
  ],
  LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 14/VBHN-BYT (TT 04/2017, hợp nhất)", clause: "Phụ lục 01 STT 141: ống van ĐMC — phẫu thuật hở/hẹp van ĐMC có kèm phồng, lóc hoặc nhiễm trùng gốc ĐMC", effective_from: "2017-03-14", note: "Đọc văn bản gốc qua OCR; ICD ánh xạ do QARICA suy ra; chưa tính tiền." },
  ],
  LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 14/VBHN-BYT (TT 04/2017, hợp nhất)", clause: "Phụ lục 01 STT 142: ống van ĐM phổi sinh học — các bệnh lý van/thân ĐM phổi liệt kê", effective_from: "2017-03-14", note: "Đọc văn bản gốc qua OCR; ICD ánh xạ do QARICA suy ra; chưa tính tiền." },
  ],
  DRUG_INDIC_GEFITINIB_NOT_NSCLC: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 395: Quỹ BHYT thanh toán 50% điều trị ung thư phổi không phải tế bào nhỏ có EGFR dương tính (STT 395).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_IMATINIB_NOT_CML_GIST: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 396: Quỹ BHYT thanh toán 80% điều trị bệnh bạch cầu tủy mạn (CML) và u mô đệm dạ dày ruột (GIST) (STT 396).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_NILOTINIB_NOT_CML: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 397: Quỹ BHYT thanh toán 80% điều trị CML không dung nạp hoặc kháng với Imatinib (STT 397).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_BENDAMUSTINE_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 347: Quỹ BHYT thanh toán 50% bệnh bạch cầu lympho mạn Binet B/C không phù hợp Fludarabin; u lympho không Hodgkin diễn tiến chậm tiến triển sau Rituximab (STT 347).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_CETUXIMAB_OUT_OF_SCOPE: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 393: Quỹ BHYT thanh toán 50% ung thư đại trực tràng di căn RAS tự nhiên; ung thư tế bào vảy vùng đầu cổ (STT 393).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_VALGANCICLOVIR_NOT_CMV_TRANSPLANT: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 285: Quỹ BHYT thanh toán 50% bệnh do CMV tái hoạt động trên người bệnh ghép tạng hoặc ghép tế bào gốc (STT 285).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_APIXABAN_NOT_COVID: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 562: Theo VBHN 15 STT 562, Quỹ BHYT chỉ thanh toán apixaban trong điều trị COVID-19 theo hướng dẫn của Bộ Y tế.", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 287: Quỹ BHYT thanh toán trong điều trị COVID-19 theo hướng dẫn của Bộ Y tế (STT 287).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_ELTROMBOPAG_NOT_ITP: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Phụ lục danh mục thuốc hóa dược, STT 483: Quỹ BHYT thanh toán khi điều trị xuất huyết giảm tiểu cầu miễn dịch mạn tính ở người lớn kháng trị với cắt lách (STT 483).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; điều kiện lâm sàng/hạng bệnh viện/tỷ lệ không kiểm hết bằng ICD → chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_AGE_MAX_METHYLPHENIDATE: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Danh mục thuốc hóa dược, STT 933: methylphenidat — thanh toán cho trẻ em dưới 16 tuổi, tại bệnh viện hạng đặc biệt, hạng I, II và bệnh viện chuyên khoa tâm thần", effective_from: "2024-12-16", note: "Đã đối chiếu ảnh trang gốc (trang 64). Điều kiện tuổi kiểm được bằng ngày sinh/ngày y lệnh; hạng bệnh viện kiểm ở quy tắc riêng. Thay đổi sau 12/2024 chưa đối chiếu." },
  ],
  DRUG_INDIC_SILIBININ_NOT_MUSHROOM_POISONING: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Danh mục thuốc hóa dược, Quỹ BHYT thanh toán điều trị ngộ độc nấm (STT 142).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_SUCCIMER_NOT_LEAD_POISONING: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Danh mục thuốc hóa dược, Quỹ BHYT thanh toán điều trị ngộ độc chì (STT 143).", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; chỉ cảnh báo, không tính tiền." },
  ],
  DRUG_INDIC_SUGAMMADEX_NO_QUALIFYING_DX: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 15/VBHN-BYT (hợp nhất TT 30/2018, 12/2024)", clause: "Danh mục thuốc hóa dược, Quỹ BHYT thanh toán sugammadex trong 6 trường hợp (STT 144): không đặt được NKQ sau giãn cơ; COPD/hen; suy tim, loạn nhịp, bệnh van tim, mạch vành; béo phì BMI >30; bệnh thần kinh–cơ; chống chỉ định neostigmin và atropin; tại BV hạng đặc biệt, hạng I.", effective_from: "2024-12-16", note: "Điều kiện đối chiếu trực tiếp ảnh trang gốc; ánh xạ ICD là của QARICA nên giữ PARTIAL. Thay đổi sau 12/2024 chưa đối chiếu; chỉ cảnh báo, không tính tiền." },
  ],
  LAB_NEED_Y90_MICROSPHERE_NO_LIVER_CANCER: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Điều 1 khoản 6 điểm a, STT 330 (N08.00.460): thanh toán 40% trong ung thư gan nguyên phát chưa di căn hoặc ung thư gan thứ phát chưa di căn ngoài gan, không thể phẫu thuật", effective_from: "2025-09-01", note: "Đã đọc văn bản gốc. ICD C22/C78.7 là ánh xạ của QARICA; 'chưa di căn', 'không thể phẫu thuật' không kiểm được từ dữ liệu. Chỉ cảnh báo." },
  ],
  LAB_NEED_CATIONIC_EMULSION_NO_OCULAR_SURFACE_PROCEDURE: [
    { kind: "LAW", verification: "PARTIAL", source: "VBHN 14/VBHN-BYT", clause: "Phụ lục 01, STT 253 (N07.03.230): thanh toán trong dịch vụ kỹ thuật là thủ thuật, phẫu thuật có can thiệp bề mặt nhãn cầu", effective_from: "2017-03-14", note: "Danh sách tên thủ thuật nhận diện là của QARICA, chưa đầy đủ; chỉ cảnh báo đối chiếu." },
  ],
  LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI: [
    { kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT (TT 39/2024)", clause: "Danh mục 2: CHT gan với chất tương phản đặc hiệu mô — đã chụp CHT gan thường nhưng chưa xác định bản chất khối u", effective_from: "2025-01-01", note: "Văn bản gốc đọc qua OCR (nhiễu); điều kiện tiên quyết chỉ kiểm được trong cùng ca. Chỉ cảnh báo, không tính tiền." },
  ],
  LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING: [
    { kind: "LAW", verification: "PARTIAL", source: "17/VBHN-BYT (TT 39/2024)", clause: "Danh mục 2: định danh kháng thể — kết quả sàng lọc kháng thể bất thường dương tính", effective_from: "2025-01-01", note: "Văn bản gốc đọc qua OCR (nhiễu); điều kiện tiên quyết chỉ kiểm được trong cùng ca. Chỉ cảnh báo, không tính tiền." },
  ],
  REF_CARD_OUTSIDE_VALIDITY: [
    { kind: "LAW", verification: "ORIGINAL_READ", source: "NĐ 188/2025/NĐ-CP", clause: "Điều 50 khoản 4: thẻ còn giá trị khi đến khám nhưng hết hạn khi đang điều trị nội trú/ban ngày/ngoại trú → thanh toán đến khi ra viện, tối đa 15 ngày kể từ ngày thẻ hết hạn", effective_from: "2025-07-01", note: "Đã đối chiếu ảnh trang gốc (trang 50) và logic: ngày vào viện sau ngày hết hạn → báo; thẻ hết hạn giữa đợt → chỉ báo khi dịch vụ vượt 15 ngày sau hết hạn (từ 01/7/2025); thiếu ngày vào viện/loại KCB điều trị → không kết luận. Chưa xét trường hợp ra viện sớm hơn (không ảnh hưởng)." },
  ],
  REF_VTYT_PAY_SEPARATELY: [
    { kind: "LAW", verification: "PARTIAL", source: "TT 24/2025/TT-BYT", clause: "Điều 2 khoản 2: bãi bỏ khoản 6 Điều 3 và cụm 'Không thanh toán riêng' ở cột Ghi chú PL01 TT 04/2017 từ 01/09/2025", effective_from: "2025-09-01", note: "Quy tắc chỉ áp cho đợt điều trị ra viện trước 01/09/2025 (nội trú/ban ngày: Điều 3 khoản 2 TT 24/2025 — vào trước, ra viện từ 01/9/2025 thì áp TT 24 cho cả đợt)." },
  ],
  // --- Đối chiếu bản gốc QĐ 3556 Bảng 1 (file Excel đính kèm QĐ, đọc lại 13/12/2026) ---
  XML_ICD_MAIN_MULTIPLE: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, MA_BENH_CHINH: chỉ ghi 01 mã bệnh chính", effective_from: "2026-11-18" },
  ],
  XML_ICD_SECONDARY_OVER_12: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, MA_BENH_KT: ghi tối đa 12 mã bệnh kèm theo", effective_from: "2026-11-18" },
  ],
  XML_ICD_SEPARATOR: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, MA_BENH_KT: nhiều mã phân cách bằng dấu chấm phẩy \";\"", effective_from: "2026-11-18" },
  ],
  DQ_INVALID_GENDER: [
    { kind: "DATA_STANDARD", verification: "ORIGINAL_READ", source: QD3556, clause: "Bảng 1, GIOI_TINH: 1 nam; 2 nữ; 3 chưa xác định", effective_from: "2026-11-18" },
  ],
  XML_TOTAL_BALANCE: [
    { kind: "DATA_STANDARD", verification: "PARTIAL", source: QD3556, clause: "Bảng 1, T_TONGCHI_BV/T_TONGCHI_BH/T_BNTT/T_BNCCT/T_BHTT: tổng các bảng XML2 và XML3", effective_from: "2026-11-18", note: "Công thức đẳng thức cân đối mà quy tắc dùng là suy luận của QARICA từ định nghĩa các trường; chưa có điều khoản nêu đẳng thức đó (T_BNCCT_LK và trường hợp cùng chi trả > 6 TLCS làm đổi công thức)." },
  ],
};
export const RULE_LEGAL: Record<string, LegalBasis[]> = { ...RULE_LEGAL_BASE, ...EXT_LEGAL };
/** VERIFIED chỉ khi MỌI căn cứ ghi cho quy tắc đều đã đọc văn bản gốc (ORIGINAL_READ); còn một căn cứ PARTIAL → PARTIAL; không có căn cứ → UNVERIFIED. */
export const legalStatusOfBases = (b: LegalBasis[] | undefined): "VERIFIED" | "PARTIAL" | "UNVERIFIED" =>
  !b || !b.length ? "UNVERIFIED" : b.every((x) => x.verification === "ORIGINAL_READ") ? "VERIFIED" : "PARTIAL";
export const legalStatusOf = (code: string) => legalStatusOfBases(RULE_LEGAL[code]);
/** Số quy tắc có TẤT CẢ căn cứ ORIGINAL_READ. */
export const legallyVerifiedRuleCount = () => Object.values(RULE_LEGAL).filter((b) => legalStatusOfBases(b) === "VERIFIED").length;
