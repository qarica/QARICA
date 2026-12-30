# Thời gian thực hiện quy trình kỹ thuật Mắt (DVKT_EYE_QTKT_SHORT_TIME)

Nguồn: Drive BHYT_EXCEL, file **THỜI GIAN DỊCH VỤ KỸ THUẬT 17.06.xlsx** (3 sheet):

| Sheet | Quyết định | Số dòng |
|---|---|---|
| 3517 | QĐ 3517/QĐ-BYT ngày 12/11/2025 | 347 |
| Table 2 | QĐ 3518/QĐ-BYT ngày 12/11/2025 | 5 |
| Table 3 | QĐ 3519/QĐ-BYT ngày 12/11/2025 | 4 |

- Dùng cột **Thời gian thực hiện theo QĐ** (mức "Khoảng a–b phút"): mức tối thiểu `a` là ngưỡng cảnh báo.
- Cột **Thời gian đề xuất BYT sau họp thống nhất các BV** (sheet 2, 3: đề xuất BV Mắt TW) chưa ban hành: chỉ ghi trong lời cảnh báo để tham khảo, không dùng kết luận.
- Bỏ QĐ 3517 STT 295 (theo dõi nhãn áp 3 ngày: tổng 45 phút trong 3 ngày, không đo được trên một dòng).
- Chưa đọc bản gốc các QĐ (không có trong Drive); căn cứ ghi `PARTIAL`.

Quy tắc: dòng có mã chương 14 (Mắt), tên dịch vụ trùng đúng tên quy trình sau chuẩn hóa (bỏ dấu, ký tự đặc biệt), có đủ giờ `NGAY_TH_YL` và `NGAY_KQ`; nếu `NGAY_KQ − NGAY_TH_YL` < mức tối thiểu thì cảnh báo mức thấp, **không tính tiền**. Đây là chuyên đề DVKT_64 BHXH tỉnh T7-8/2026 ("thực hiện DVKT không đủ thời gian theo quy định") cho phần kỹ thuật Mắt. Phần YHCT/PHCN chưa có bảng thời gian trong Drive.

Danh mục kỹ thuật bệnh viện (30/12/2026): 49/232 kỹ thuật chương 14 trùng đúng tên quy trình (phần còn lại đặt tên theo danh mục cũ, không tự ghép để tránh báo sai).

Sinh lại `src/lib/bhyt-eye-qtkt-time.generated.ts`: đọc 3 sheet bằng openpyxl, lấy cột 2 (tên), cột 3 (`Khoảng a-b phút` → a, b), cột 4 (đề xuất; "Không thay đổi" → rỗng), chuẩn hóa tên như `normHeader`, tên trùng giữ mức tối thiểu thấp hơn.
