# BHYT — văn bản gốc đã đọc trong đợt rà soát này (không chứa dữ liệu nội bộ/nhân sự/người bệnh)

Chỉ ghi tên văn bản và điều khoản đã đọc trực tiếp bản gốc (từ kho tài liệu của đơn vị); không đính kèm liên kết kho nội bộ.

| Văn bản (bản gốc đã đọc) | Điều khoản/phụ lục đã đối chiếu | Dùng cho | Trạng thái xác minh |
|---|---|---|---|
| QĐ 1804/QĐ-BYT ngày 19/6/2026 (Phụ lục 01: 16 mã MA_LOAI_KCB; Phụ lục 02: danh mục mã khoa K01–K60, cơ sở chọn mã gần nhất) | Điều 2 (hiệu lực từ ngày ký; thực hiện chậm nhất 01/8/2026), PL01, PL02 | Phân loại loại KCB 01–16; mã khoa là danh mục chọn gần nhất, KHÔNG xác định loại KCB | Đã đọc bản gốc |
| QĐ 3176/QĐ-BYT (bản quét OCR, rất nhiễu) | TYLE_TT_DV (ngày giường nhiều khoa, nằm ghép), đối chiếu với QĐ 3556 | Xác nhận công thức THANH_TIEN_BH = SL × ĐƠN_GIÁ_BH × TYLE_TT_DV/100 × TYLE_TT_BH/100 | Đọc một phần (OCR kém); không dùng làm căn cứ độc lập |
| QĐ 3556/QĐ-BYT ngày 18/11/2026 (sửa QĐ 3176, 4750, 130) – văn bản + bảng chuẩn dữ liệu đầu ra (Bảng 1–15) | Bảng 1 MA_LOAI_KCB, SO_NGAY_DTRI, NGAY_RA; Bảng 3 MA_KHOA, MA_GIUONG, TYLE_TT_DV, NGAY_YL/TH_YL/KQ; Điều 3 hiệu lực "kể từ ngày ký" | Phân loại loại KCB 01–09 (nhiều mã ";"); công thức SO_NGAY_DTRI theo từng loại; định dạng MA_GIUONG (chuẩn cũ H/T/C/K### và chuẩn mới X.Y.ZZZ[.MAKHOA]); tỷ lệ ngày giường (2 khoa/ngày: 0,5 & 100; ghép 2: 0,5 & 50; ghép ≥3: 0,5 & 33 theo bản đính chính — bản gốc chưa đính chính ghi 0,33; băng ca/giường gấp: 50) | Đã đọc bản gốc |
| TT 39/2024/TT-BYT (sửa TT 35/2016) Điều 4c | Khoản 1–5 | Cách tính ngày giường (>4h–<24h = 1 ngày; ≤4h không tính giường nội trú), 2 khoa trong ngày = ½ ngày/khoa, ≥3 khoa = trung bình, giường ghép ½ / ⅓, giường phẫu thuật tối đa 10 ngày | Đã đọc bản gốc |
| "Bảng mô tả chức năng cảnh báo giường" (tài liệu mô tả chức năng, không phải văn bản pháp luật) | toàn văn | Công suất giường: ngưỡng cấu hình 90%, tối thiểu 2 giường — cấu hình cơ sở, không phải quy định | Đã đọc; xếp loại "cấu hình bệnh viện" |
| Tài liệu tập huấn "Buổi 2 – Hướng dẫn thanh toán BHYT KB và ngày giường" | toàn văn | Nguồn thứ cấp: chỉ dùng để định hướng, không dùng làm căn cứ pháp lý | Thứ cấp |

## Chưa đọc được bản gốc (ảnh hưởng quy tắc)
- Phụ lục 3 QĐ 5937/QĐ-BYT (MA_NHOM): bảng trong `bhyt-ma-nhom.ts` lấy từ danh mục FHIR của BYT (nguồn thứ cấp) → toàn bộ mã vẫn `verified:false`.
- Danh sách nhân sự KBCB BHYT (file Drive, dạng ảnh quét không có lớp chữ): chỉ xem được cấu trúc cột (MA_KHOA, MA_BHXH, MACCHN, PHAMVI_CMCB, THOIGIAN_NGAY, THOIGIAN_TUAN, TU_NGAY); không trích dữ liệu cá nhân. File "DANH SÁCH NHÂN SỰ HÀNH NGHỀ" lớn hơn 10 MB nên không tải được qua connector.
- CV 644/TTKS-NV và chuyên đề KT251 (ngưỡng nằm ghép 4h): chưa tìm thấy bản gốc; ngưỡng 4h có căn cứ độc lập ở TT 39/2024 Điều 4c khoản 4 nhưng công thức "tiền kiểm tra" vẫn chỉ là phương án đối chiếu.
- QĐ 3176 (PDF 14 MB), QĐ 130, QĐ 4750 bản đầy đủ: chưa đọc đủ.
- Số quy tắc có căn cứ pháp lý đã xác minh bản gốc theo đủ 18 mục của Rule Master: **9/242** (xem `src/lib/bhyt-rule-legal.ts`) (đợt này chỉ xác minh nền tảng dữ liệu: MA_LOAI_KCB, SO_NGAY_DTRI, MA_GIUONG, hệ số ngày giường).

## Bổ sung (lượt tiếp theo)
- **TT 39/2024/TT-BYT Điều 4c** đọc lại đầy đủ khoản 1–14: khoản 2 (≥ 3 khoa: khoa nằm > 04 giờ), khoản 3 (giá giường ngoại khoa tối đa 10 ngày sau phẫu thuật, kể cả chuyển khoa nội/chuyển viện), khoản 5–6 (ICU/HSCC cần điều kiện cơ sở theo QĐ 01/2008 và TT 03/2023 — chưa hiện thực: cần cấu hình khoa đủ điều kiện), khoản 14 (điều trị trước mổ → giá nội khoa — chưa hiện thực: cần dữ liệu chỉ định phẫu thuật).
- **Danh sách nhân sự KCB BHYT (PDF ảnh quét)**: thử OCR cục bộ (RapidOCR/ONNX, không gửi dịch vụ ngoài); nhận được tiêu đề cột và ~420 ô chữ/trang nhưng chất lượng nhiễu (mã sai một ký tự sẽ gây kết luận "chưa đăng ký" sai) → KHÔNG đưa vào hệ thống. Cần bản Excel. Không lưu dữ liệu cá nhân trong repo.
- **Chưa đọc/chưa xác minh**: QĐ 3176 bản gốc, CV 644, NĐ 96/2023 Điều 67, QĐ 5937 PL3 bản gốc, TT 20/2022, các chuyên đề xuất toán (thư mục "8. Chuyên đề xuất toán BHYT") — 233+ quy tắc vẫn chưa có căn cứ đã đối chiếu.
