# P3 — Báo cáo rà soát 13 quy tắc tiền giường (cập nhật 16/12/2026)

Nguồn: `docs/bhyt/acceptance-matrix.md` (phiếu rà). Kết quả chỉ là đề xuất, không phải ký nghiệm thu.

## Quy tắc chưa rõ căn cứ: có đúng 4, không phải 5
Báo cáo miệng trước đó ghi nhầm "5 quy tắc"; ma trận chỉ có 4 mã ở trạng thái "Chưa rõ căn cứ":

| Mã | Căn cứ đang dựa | Trạng thái xác minh |
|---|---|---|
| `BED_DAILY_TURNOVER_OVER_6` | Ngưỡng 6 lượt theo CV 8216/BHXH-CĐBHYT | Đã có bản tham khảo (ghi nhận ngày 10/11/2026); CHƯA kiểm tra xác thực, hiệu lực, phạm vi → REVIEW_REQUIRED |
| `BED_NO_CARE_DAY` | CV 4262/BHXH-CSYT ngày 28/10/2016, mục 1 khoản 1.5 | Đã tìm thấy nội dung; CHƯA kiểm tra hiệu lực hiện hành và phạm vi → REVIEW_REQUIRED |
| `BED_EARLY_DISCHARGE` | Mốc 09 giờ chỉ có trong sổ tay giám định BHXH | Nguồn thứ cấp → REVIEW_REQUIRED |
| `BED_DELIVERY_OVER_NORM` | Định mức 3 ngày đẻ thường, 5–7 ngày mổ lấy thai trong sổ tay | Nguồn thứ cấp → REVIEW_REQUIRED |

Nguyên tắc giữ nguyên: các quy tắc này chỉ cảnh báo đối chiếu, tiền nguy cơ không được cộng như số xuất toán; không nâng mức xác minh khi chưa đọc văn bản gốc.

## 9 quy tắc còn lại
Phiếu rà ghi "Đạt" hoặc "Đạt sau sửa" (`BED_FOLDING_FULL_PRICE`, `BED_MULTI_DEPT_DAY_OVER`, `BED_OVER_CAPACITY`, `BED_SHARED_UNDERPAID_RATIO`, `BED_SHORT_STAY`, `BED_STATISTICAL_EXCESS`, `BED_SURGICAL_PRICE_*`); chờ người duyệt ký.
