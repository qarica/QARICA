import { normHeader } from "./technique-sources";
/** Ba quyết định Bộ Y tế tháng 12/2026; chỉ dùng làm căn cứ cho quy tắc rà soát BHYT, chuyên đề và nhắc rà soát phác đồ nội bộ cùng bệnh, không gắn vào danh mục kỹ thuật. */
export const GUIDELINE_DOCS = {
  QD4031: "QĐ 4031/QĐ-BYT ngày 25/12/2026 – Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2",
  QD3848: "QĐ 3848/QĐ-BYT ngày 08/12/2026 – Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue",
  QD4035: "QĐ 4035/QĐ-BYT ngày 25/12/2026 – Hướng dẫn chẩn đoán và điều trị bệnh theo YHCT, kết hợp YHCT với YHHĐ, tập IV",
} as const;

/**
 * Hướng dẫn chẩn đoán, điều trị hiện hành của Bộ Y tế cho các bệnh mà quy tắc và chuyên đề BHYT nhắc tới (đối chiếu ngày 27/12/2026, đọc toàn văn trên Thư viện Pháp luật hoặc bản chép toàn văn).
 * Chỉ dùng làm căn cứ chuyên môn cho quy tắc và chuyên đề, không gắn vào danh mục kỹ thuật.
 */
export const BYT_GUIDELINES = {
  QD1740: "QĐ 1740/QĐ-BYT ngày 16/6/2026 (viêm gan vi rút B)",
  QD2855: "QĐ 2855/QĐ-BYT ngày 25/9/2024 (viêm gan vi rút C)",
  QD2131: "QĐ 2131/QĐ-BYT ngày 14/7/2026 (bệnh phổi tắc nghẽn mạn tính)",
  QD3592: "QĐ 3592/QĐ-BYT ngày 20/11/2026 (các bệnh dị ứng – miễn dịch lâm sàng, gồm hen phế quản)",
  QD162: "QĐ 162/QĐ-BYT ngày 19/01/2024 (bệnh lao)",
  QD1857: "QĐ 1857/QĐ-BYT ngày 05/7/2022 (suy tim)",
  QD2248: "QĐ 2248/QĐ-BYT ngày 19/5/2023 (hội chứng mạch vành mạn)",
  QD1832: "QĐ 1832/QĐ-BYT ngày 01/7/2022 (bệnh lý huyết học)",
  QD678: "QĐ 678/QĐ-BYT ngày 26/02/2025 (dự phòng lây truyền HIV, viêm gan B, giang mai từ mẹ sang con)",
  QD2671: "QĐ 2671/QĐ-BYT ngày 26/6/2023 (COVID-19)",
  QD2388: "QĐ 2388/QĐ-BYT ngày 12/8/2024 (bệnh thận mạn)",
  QD3312_2024: "QĐ 3312/QĐ-BYT ngày 05/11/2024 (đột quỵ não)",
  QD1840: "QĐ 1840/QĐ-BYT ngày 03/6/2025 (cúm mùa)",
  QD3510: "QĐ 3510/QĐ-BYT ngày 11/11/2025 (bệnh thần kinh đái tháo đường)",
  QD1019: "QĐ 1019/QĐ-BYT ngày 26/3/2025 (sởi)",
  QD292: "QĐ 292/QĐ-BYT ngày 06/02/2024 (tay chân miệng)",
  QD1470: "QĐ 1470/QĐ-BYT ngày 29/5/2024 (sàng lọc và quản lý đái tháo đường thai kỳ)",
  QD2558: "QĐ 2558/QĐ-BYT ngày 20/9/2022 (bệnh võng mạc đái tháo đường)",
  QD2147: "QĐ 2147/QĐ-BYT ngày 15/7/2026 (viêm phổi mắc phải cộng đồng ở người lớn)",
  QD5968: "QĐ 5968/QĐ-BYT ngày 31/12/2021 (điều trị và chăm sóc HIV/AIDS)",
  QD3129: "QĐ 3129/QĐ-BYT ngày 17/7/2020 (ung thư biểu mô tế bào gan)",
  QD3610: "QĐ 3610/QĐ-BYT ngày 31/8/2015 (chẩn đoán và xử trí ngộ độc)",
  QD3108: "QĐ 3108/QĐ-BYT ngày 28/7/2015 (một số bệnh răng hàm mặt)",
  QD1493: "QĐ 1493/QĐ-BYT ngày 22/4/2015 (chẩn đoán và xử trí hồi sức tích cực)",
  QD361: "QĐ 361/QĐ-BYT ngày 25/01/2014 (bệnh cơ xương khớp)",
  QD3879: "QĐ 3879/QĐ-BYT ngày 30/9/2014 (bệnh nội tiết – chuyển hóa; bài béo phì đã thay bằng QĐ 2892/QĐ-BYT năm 2022)",
  QD315: "QĐ 315/QĐ-BYT ngày 29/01/2015 (bệnh sản phụ khoa)",
  QD1531: "QĐ 1531/QĐ-BYT ngày 24/3/2023 (triệu chứng đường tiểu dưới do tăng sinh lành tính tuyến tiền liệt)",
  QD3429: "QĐ 3429/QĐ-BYT ngày 14/7/2021 (nhiễm nấm xâm lấn)",
  QD1514: "QĐ 1514/QĐ-BYT ngày 01/4/2020 (một số bệnh ung bướu)",
} as const;

/** Quy trình kỹ thuật Bộ Y tế mới thay quy trình cũ mà chuyên đề còn ghi (đọc điều khoản thay thế của quyết định mới ngày 27/12/2026). Chỉ dùng ở thư viện chuyên đề. */
export const BYT_QTKT = {
  QD622: "QĐ 622/QĐ-BYT ngày 11/3/2026 (quy trình kỹ thuật chẩn đoán hình ảnh, Điện quang tập 1)",
  QD3553: "QĐ 3553/QĐ-BYT ngày 14/11/2025 (quy trình kỹ thuật phục hồi chức năng tập 1)",
  QD3634: "QĐ 3634/QĐ-BYT ngày 24/11/2025 (quy trình kỹ thuật răng hàm mặt tập 1)",
  QD2633: "QĐ 2633/QĐ-BYT ngày 19/8/2025 (quy trình kỹ thuật vi sinh tập 1)",
  QD3632: "QĐ 3632/QĐ-BYT ngày 24/11/2025 (quy trình kỹ thuật tạo máu và lympho tập 1.1)",
  QD2644: "QĐ 2644/QĐ-BYT ngày 20/8/2025 (quy trình kỹ thuật hóa trị tập 1)",
  QD3365: "QĐ 3365/QĐ-BYT ngày 29/10/2025 (quy trình kỹ thuật tiết niệu tập 1.1)",
} as const;

/** Nhận số hiệu quyết định Bộ Y tế trong chữ: "QĐ 3310/QĐ-BYT", "3310/QĐ-BYT", "Quyết định số 3310" (không nhận số dài hơn hay số hiệu của cơ quan khác). */
const qd = (n: string) => new RegExp(`(?<![\\d/])${n}\\s*\\/\\s*Q[ĐD]-BYT|Q[ĐD]\\s*(?:số\\s*)?${n}(?![\\d/])|Quyết định\\s*(?:số\\s*)?${n}(?![\\d/])`, "i");

/**
 * Hướng dẫn chẩn đoán, điều trị của Bộ Y tế ban hành tháng 12/2026 (đã đọc bản PDF gốc ngày 27/12/2026) và văn bản cũ mà chúng thay thế.
 * Dùng để nối hai nơi trong QARICA: thư viện chuyên đề (dòng còn ghi văn bản cũ) và thư viện văn bản của bệnh viện (phác đồ nội bộ ban hành trước ngày có hướng dẫn mới). Không gắn vào Danh mục kỹ thuật: phác đồ là căn cứ theo bệnh, không phải căn cứ của kỹ thuật.
 * Chỉ hiển thị cảnh báo đối chiếu, không sửa dữ liệu đã nạp.
 */
export type GuidelineUpdate = {
  id: string;
  /** Tên quyết định mới. */
  doc: string;
  /** Ngày ký, cũng là ngày có hiệu lực (ISO). */
  date: string;
  /** Văn bản bị thay thế: nhận diện theo số hiệu, nhãn hiển thị và điều khoản của QĐ mới nói việc thay thế. */
  replaces?: { test: RegExp; label: string; clause: string };
  /** Tên phác đồ nội bộ cùng bệnh (đã bỏ dấu, chữ thường). Bỏ trống: chỉ nêu văn bản thay thế trong chuyên đề, không nhắc rà soát thư viện văn bản. */
  topic?: RegExp;
  /** Phần trong quyết định mới tương ứng. */
  /** Phần cụ thể của văn bản mới cần đối chiếu; bỏ trống khi áp dụng cả văn bản. */
  part?: string;
};

export const GUIDELINE_UPDATES: GuidelineUpdate[] = [
  { id: "DM2", doc: GUIDELINE_DOCS.QD4031, date: "2026-12-25", replaces: { test: /5481 ?\/ ?QD-BYT|QD 5481\b|\b5481\/QĐ-BYT|QĐ 5481\b/i, label: "QĐ 5481/QĐ-BYT ngày 30/12/2020", clause: "Điều 3" }, topic: /(dai thao duong|tieu duong|\bdtd\b).*(type|tip|typ) ?(2|ii)\b|(dai thao duong|tieu duong)$/ },
  { id: "GDM", doc: GUIDELINE_DOCS.QD4031, date: "2026-12-25", topic: /(dai thao duong|tieu duong).*thai ky/, part: "đái tháo đường thai kỳ (tiêu chí nhập viện trang 80)" },
  { id: "DENGUE", doc: GUIDELINE_DOCS.QD3848, date: "2026-12-08", replaces: { test: /2760 ?\/ ?QD-BYT|\b2760\/QĐ-BYT|QĐ 2760\b/i, label: "QĐ 2760/QĐ-BYT ngày 04/7/2023", clause: "Điều 1" }, topic: /sot xuat huyet|dengue/ },
  { id: "YHCT_TRIGGER", doc: GUIDELINE_DOCS.QD4035, date: "2026-12-25", topic: /ngon tay lo xo|viem gan gap/, part: "Bài 2 Viêm gân gấp ngón tay (ngón tay lò xo)" },
  { id: "YHCT_OTHERS", doc: GUIDELINE_DOCS.QD4035, date: "2026-12-25", topic: /(y hoc co truyen|yhct|dong y).*(zona|kinh nguyet|thieu mau|xo gan)|(zona|kinh nguyet|thieu mau|xo gan).*(y hoc co truyen|yhct|dong y)/, part: "Đau thần kinh sau zona, rối loạn kinh nguyệt, thiếu máu, xơ gan theo y học cổ truyền" },
  // Các cặp thay thế dưới đây chỉ để chuyên đề còn ghi văn bản cũ hiện dòng nhắc; điều khoản ghi đúng như quyết định mới.
  { id: "HBV_3310", doc: BYT_GUIDELINES.QD1740, date: "2026-06-16", replaces: { test: qd("3310"), label: "QĐ 3310/QĐ-BYT ngày 29/7/2019", clause: "Điều 3" } },
  { id: "HBV_5448", doc: BYT_GUIDELINES.QD1740, date: "2026-06-16", replaces: { test: qd("5448"), label: "QĐ 5448/QĐ-BYT ngày 30/12/2014", clause: "đã được QĐ 3310/QĐ-BYT năm 2019 thay thế, QĐ 3310 được Điều 3 QĐ 1740 thay thế" } },
  { id: "HCV_2065", doc: BYT_GUIDELINES.QD2855, date: "2024-09-25", replaces: { test: qd("2065"), label: "QĐ 2065/QĐ-BYT ngày 29/4/2021", clause: "quyết định mới ghi thay thế" } },
  { id: "HCV_5012", doc: BYT_GUIDELINES.QD2855, date: "2024-09-25", replaces: { test: qd("5012"), label: "QĐ 5012/QĐ-BYT năm 2016", clause: "đã được QĐ 2065/QĐ-BYT năm 2021 thay thế, QĐ 2065 được QĐ 2855 thay thế" } },
  { id: "COPD_2767", doc: BYT_GUIDELINES.QD2131, date: "2026-07-14", replaces: { test: qd("2767"), label: "QĐ 2767/QĐ-BYT ngày 04/7/2023", clause: "Điều 3" } },
  { id: "COPD_3874", doc: BYT_GUIDELINES.QD2131, date: "2026-07-14", replaces: { test: qd("3874"), label: "QĐ 3874/QĐ-BYT năm 2018", clause: "đã được QĐ 2767/QĐ-BYT năm 2023 thay thế, QĐ 2767 được Điều 3 QĐ 2131 thay thế" } },
  { id: "ASTHMA_3942", doc: BYT_GUIDELINES.QD3592, date: "2026-11-20", replaces: { test: qd("3942"), label: "QĐ 3942/QĐ-BYT ngày 02/10/2014", clause: "Điều 3" } },
  { id: "TB_1314", doc: BYT_GUIDELINES.QD162, date: "2024-01-19", replaces: { test: qd("1314"), label: "QĐ 1314/QĐ-BYT ngày 24/3/2020", clause: "Điều 3" } },
  { id: "HF_1762", doc: BYT_GUIDELINES.QD1857, date: "2022-07-05", replaces: { test: qd("1762"), label: "QĐ 1762/QĐ-BYT ngày 17/4/2020", clause: "Điều 3" } },
  { id: "HEMA_1494", doc: BYT_GUIDELINES.QD1832, date: "2022-07-01", replaces: { test: qd("1494"), label: "QĐ 1494/QĐ-BYT ngày 22/4/2015", clause: "Điều 3" } },
  { id: "PMTCT_2834", doc: BYT_GUIDELINES.QD678, date: "2025-02-26", replaces: { test: qd("2834"), label: "QĐ 2834/QĐ-BYT ngày 04/7/2019", clause: "Điều 2" } },
  { id: "COVID_250", doc: BYT_GUIDELINES.QD2671, date: "2023-06-26", replaces: { test: qd("250"), label: "QĐ 250/QĐ-BYT năm 2022", clause: "Điều 1" } },
  { id: "COVID_437", doc: BYT_GUIDELINES.QD2671, date: "2023-06-26", replaces: { test: qd("437"), label: "QĐ 437/QĐ-BYT năm 2022", clause: "Điều 1" } },
  { id: "STROKE_5331", doc: BYT_GUIDELINES.QD3312_2024, date: "2024-11-05", replaces: { test: qd("5331"), label: "QĐ 5331/QĐ-BYT ngày 23/12/2020", clause: "Điều 3" } },
  { id: "FLU_2078", doc: BYT_GUIDELINES.QD1840, date: "2025-06-03", replaces: { test: qd("2078"), label: "QĐ 2078/QĐ-BYT ngày 23/6/2011", clause: "Điều 3" } },
  { id: "MEASLES_1327", doc: BYT_GUIDELINES.QD1019, date: "2025-03-26", replaces: { test: qd("1327"), label: "QĐ 1327/QĐ-BYT ngày 18/4/2014", clause: "Điều 3" } },
  { id: "HFMD_1003", doc: BYT_GUIDELINES.QD292, date: "2024-02-06", replaces: { test: qd("1003"), label: "QĐ 1003/QĐ-BYT ngày 30/3/2012", clause: "Điều 1" } },
  { id: "GDM_6173", doc: BYT_GUIDELINES.QD1470, date: "2024-05-29", replaces: { test: qd("6173"), label: "QĐ 6173/QĐ-BYT ngày 12/10/2018", clause: "Điều 3" } },
  { id: "CAP_4815", doc: BYT_GUIDELINES.QD2147, date: "2026-07-15", replaces: { test: qd("4815"), label: "QĐ 4815/QĐ-BYT ngày 20/11/2020", clause: "Điều 3" } },
  { id: "HIV_5456", doc: BYT_GUIDELINES.QD5968, date: "2021-12-31", replaces: { test: qd("5456"), label: "QĐ 5456/QĐ-BYT ngày 20/11/2019", clause: "Điều 2" } },
  // Quy trình kỹ thuật (không phải phác đồ) mà chuyên đề còn ghi; thay một phần thì nêu rõ quy trình nào.
  { id: "QTKT_25", doc: BYT_QTKT.QD622, date: "2026-03-11", replaces: { test: qd("25"), label: "QĐ 25/QĐ-BYT ngày 03/01/2014 (quy trình kỹ thuật chẩn đoán hình ảnh)", clause: "QĐ 2775/QĐ-BYT ngày 29/8/2025 Điều 3 thay QĐ 25, rồi QĐ 622 Điều 3 thay QĐ 2775" } },
  { id: "QTKT_54", doc: BYT_QTKT.QD3553, date: "2025-11-14", replaces: { test: qd("54"), label: "QĐ 54/QĐ-BYT ngày 06/01/2014 (quy trình kỹ thuật phục hồi chức năng)", clause: "Điều 4" } },
  { id: "QTKT_3207", doc: BYT_QTKT.QD3634, date: "2025-11-24", replaces: { test: qd("3207"), label: "QĐ 3207/QĐ-BYT ngày 29/8/2013 (quy trình kỹ thuật răng hàm mặt)", clause: "Điều 3" } },
  { id: "QTKT_26", doc: BYT_QTKT.QD2633, date: "2025-08-19", replaces: { test: qd("26"), label: "QĐ 26/QĐ-BYT (quy trình kỹ thuật vi sinh y học)", clause: "Điều 3 bãi bỏ quy trình số 1–18, 31–32, 38–231; các quy trình khác còn hiệu lực" } },
  { id: "QTKT_6769", doc: BYT_QTKT.QD2633, date: "2025-08-19", replaces: { test: qd("6769"), label: "QĐ 6769/QĐ-BYT năm 2018 (quy trình kỹ thuật vi sinh)", clause: "Điều 3 bãi bỏ quy trình số 1, 3–45, 47–77, 83; các quy trình khác còn hiệu lực" } },
  { id: "QTKT_3336", doc: BYT_QTKT.QD3632, date: "2025-11-24", replaces: { test: qd("3336"), label: "QĐ 3336/QĐ-BYT ngày 20/7/2017 (quy trình kỹ thuật huyết học)", clause: "thay một phần theo phụ lục; các quy trình khác còn hiệu lực" } },
  { id: "QTKT_3338", doc: BYT_QTKT.QD2644, date: "2025-08-20", replaces: { test: qd("3338"), label: "QĐ 3338/QĐ-BYT ngày 09/9/2013 (quy trình kỹ thuật ung bướu)", clause: "Điều 3 bãi bỏ quy trình số 64, 65, 191, 192, 250–253; các quy trình khác còn hiệu lực" } },
  { id: "QTKT_1904", doc: BYT_QTKT.QD3365, date: "2025-10-29", replaces: { test: qd("1904"), label: "QĐ 1904/QĐ-BYT ngày 30/5/2014 (quy trình kỹ thuật thận tiết niệu)", clause: "Điều 3 thay một số quy trình theo phụ lục, kể cả quy trình khác tên cùng bản chất; các quy trình khác còn hiệu lực" } },
  { id: "QTKT_2482", doc: BYT_QTKT.QD3365, date: "2025-10-29", replaces: { test: qd("2482"), label: "QĐ 2482/QĐ-BYT ngày 13/4/2018 (quy trình kỹ thuật thận tiết niệu)", clause: "Điều 3 thay một số quy trình theo phụ lục (thận nhân tạo cấp cứu, chu kỳ, HDF-Online ở mục 38, 39, 19 của tài liệu mới); các quy trình khác còn hiệu lực" } },
  { id: "CKD_3931", doc: BYT_GUIDELINES.QD2388, date: "2024-08-12", replaces: { test: qd("3931"), label: "QĐ 3931/QĐ-BYT ngày 21/9/2015 (các bài bệnh thận mạn, bệnh thận đái tháo đường, bệnh thận IgA, viêm thận lupus)", clause: "Điều 3 bãi bỏ bốn bài này; các bài khác của QĐ 3931 còn hiệu lực" } },
];

/**
 * Phác đồ Bộ Y tế hiện hành liên quan tới từng chuyên đề (theo mã chuyên đề trong file BHXH), kể cả khi chuyên đề không ghi số văn bản.
 * Là căn cứ chuyên môn khi giải trình; không thay nội dung chuyên đề và không phải điều kiện thanh toán.
 */
export const TOPIC_GUIDELINES: Record<string, string[]> = {
  "CLS.03": [`${GUIDELINE_DOCS.QD4031.split(" – ")[0]} (đái tháo đường típ 2) Bảng 2.1 trang 18–19: điện tâm đồ 3–6 tháng/lần, siêu âm ổ bụng 6 tháng/lần, X-quang ngực 1 năm/lần, tùy tình trạng người bệnh`, `${BYT_GUIDELINES.QD361} bài loãng xương (trang 169–174): chẩn đoán bằng đo DXA cột sống thắt lưng và cổ xương đùi (T-score ≤ −2,5), theo dõi đo DXA mỗi 2 năm`],
  "CLS.04": [`${BYT_GUIDELINES.QD3879} chương bệnh tuyến giáp: siêu âm tuyến giáp có trong chẩn đoán Basedow; bài không nêu siêu âm hạch cổ, phần mềm vùng cổ làm kèm`, `${BYT_GUIDELINES.QD2131}: chẩn đoán dựa trên FEV1/FVC < 70% sau test giãn phế quản, đo chức năng hô hấp 3–6 tháng/lần khi theo dõi`, `${BYT_GUIDELINES.QD3592}: chẩn đoán hen cần FEV1 tăng > 12% và > 200 mL sau giãn phế quản`],
  "CLS.07": [`${BYT_GUIDELINES.QD2147}: procalcitonin trong 24 giờ đầu, ngày 3 và ngày 5–7 của kháng sinh; cấy máu 2 vị trí trước kháng sinh ở người nhập viện; ngoại trú không xét nghiệm vi sinh thường quy`, `${GUIDELINE_DOCS.QD3848.split(" – ")[0]} (sốt xuất huyết Dengue) mục 2.1.2: NS1 ngày 1–7 (ưu tiên 5 ngày đầu); IgM, IgG từ ngày thứ 5 nếu NS1 âm tính`],
  "CLS.09": [`${BYT_GUIDELINES.QD1740}: HBV DNA tuần 12, 24, 48 rồi 24–48 tuần/lần hoặc khi ALT tăng; đang điều trị AFP 24 tuần/lần; chưa điều trị sàng lọc ung thư gan 24–48 tuần theo nguy cơ (mục 4.3.1), mục 4.3.2b ghi 12–24 tuần`, `${BYT_GUIDELINES.QD2855}: HCV RNA trước điều trị và tuần 12 sau kết thúc điều trị (được làm tuần 12–24); sau khỏi bệnh, xơ hóa F3 trở lên siêu âm kèm AFP mỗi 6 tháng`, `${BYT_GUIDELINES.QD1832}: còn hiệu lực, đã thay QĐ 1494/QĐ-BYT năm 2015`, `${BYT_GUIDELINES.QD3129}: sàng lọc ung thư gan bằng siêu âm kèm AFP, AFP-L3, PIVKA-II mỗi 6 tháng ở nhóm nguy cơ cao, mỗi 3 tháng ở xơ gan do vi rút B, C; sau điều trị AFP làm khi cần, không quy định tần suất`],
  "CLS.10": [`${BYT_GUIDELINES.QD2388} Bảng 13 trang 39: người lọc máu chưa thiếu máu xét nghiệm công thức máu, sắt, ferritin ít nhất 3 tháng/lần; đang thiếu máu chưa dùng EPO ít nhất 1 lần/tháng. Lịch xét nghiệm định kỳ ở chương 6 (trang 88–89) chưa đọc được bản điện tử`],
  "CLS.11": [`${BYT_GUIDELINES.QD678}: mọi phụ nữ mang thai xét nghiệm HIV, viêm gan B, giang mai ở lần khám thai đầu; nhóm nguy cơ cao xét nghiệm lại vào 3 tháng cuối`],
  "PT.07": [`${BYT_GUIDELINES.QD3108} trang 50: điều trị tủy răng viêm tủy không hồi phục có bước 7 chụp X-quang kiểm tra trước khi hàn kín hệ thống ống tủy; X-quang có trong cận lâm sàng chẩn đoán (trang 47, 49, 53)`],
  "CLS.08": [`${GUIDELINE_DOCS.QD4031.split(" – ")[0]} (đái tháo đường típ 2) Bảng 2.1 trang 18: HbA1c mỗi 3 tháng khi theo dõi`, `${BYT_GUIDELINES.QD2147}: procalcitonin trong 24 giờ đầu, ngày 3 và ngày 5–7 của kháng sinh`, `${BYT_GUIDELINES.QD1857}: NT-proBNP ngoại trú ≥ 125 pg/mL, nhập viện ≥ 300 pg/mL; BNP ngoại trú ≥ 35 pg/mL, nhập viện ≥ 100 pg/mL gợi ý suy tim`],
  "TG.07": [`${BYT_GUIDELINES.QD1493}: có bài suy hô hấp cấp, hội chứng suy hô hấp cấp tiến triển (ARDS), sốc giảm thể tích, sốc tim, sốc nhiễm khuẩn, tổn thương thận cấp, trạng thái động kinh, rối loạn điện giải và toan kiềm`],
  "TH.08": [`${BYT_GUIDELINES.QD1493}: có bài suy hô hấp cấp, ARDS, viêm phổi liên quan thở máy`],
  "TH01": [`${BYT_GUIDELINES.QD3312_2024} mục 4.3.10: nhồi máu não cấp có thể dùng thuốc bảo vệ thần kinh được cấp phép, phạm vi chỉ định phù hợp (citicolin, cerebrolysin, cholin alfoscerat, piracetam…), không ghi mức khuyến cáo`],
  "TH_TP05": [`${BYT_GUIDELINES.QD1857}: SGLT2i là một trong 4 nhóm thuốc nền của suy tim phân suất tống máu giảm, dùng cả khi không có đái tháo đường`, `${BYT_GUIDELINES.QD2388}: SGLT2i cho bệnh thận mạn`],
  "TH_TP08": [`${BYT_GUIDELINES.QD3510}: đau thần kinh do đái tháo đường dùng pregabalin, gabapentin (300 mg tăng dần đến 1.200–3.600 mg/ngày), duloxetin, venlafaxin, amitriptylin là thuốc hàng 1`],
  "TH_TP17": [`${BYT_GUIDELINES.QD1840} mục 2.1: kháng vi rút càng sớm càng tốt cho ca nặng và ca nhẹ có yếu tố nguy cơ; oseltamivir người lớn 75 mg × 2 lần/ngày × 5 ngày`],
  "KT84": [`${BYT_GUIDELINES.QD1857}: chẹn beta chống chỉ định khi suy tim mất bù; NSAID, corticoid là yếu tố làm suy tim mất bù`],
};

/** Phác đồ hiện hành liên quan tới chuyên đề theo mã (bỏ khoảng trắng, chữ hoa). */
export function topicGuidelines(code: string | null | undefined): string[] {
  if (!code) return [];
  return TOPIC_GUIDELINES[code.replace(/\s+/g, "").toUpperCase()] ?? [];
}

/** Văn bản cũ đã được thay thế mà đoạn chữ còn ghi. */
export function replacedDocsIn(text: string | null | undefined): { old: string; doc: string; date: string; clause: string }[] {
  if (!text) return [];
  return GUIDELINE_UPDATES.filter((u) => u.replaces && u.replaces.test.test(text)).map((u) => ({ old: u.replaces!.label, doc: u.doc, date: u.date, clause: u.replaces!.clause }));
}

const PROTOCOL_TYPES = new Set(["CLINICAL_PROTOCOL", "CLINICAL_GUIDELINE"]);

/** Phác đồ/hướng dẫn nội bộ ban hành trước ngày Bộ Y tế có hướng dẫn mới cùng bệnh (cần rà soát cập nhật). */
export function newerGuidelinesFor(doc: { title: string; document_type: string; effective_date?: string | null; created_at?: string | null }): GuidelineUpdate[] {
  if (!PROTOCOL_TYPES.has(doc.document_type)) return [];
  const t = normHeader(doc.title);
  const since = (doc.effective_date || doc.created_at || "").slice(0, 10);
  return GUIDELINE_UPDATES.filter((u) => !!u.topic && u.topic.test(t) && (!since || since < u.date)).filter((u, i, a) => a.findIndex((x) => x.doc === u.doc && x.part === u.part) === i);
}
