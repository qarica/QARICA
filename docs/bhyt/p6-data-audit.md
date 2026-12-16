# P6 — Kiểm toán nhất quán dữ liệu quy tắc (16/12/2026)

Đo trực tiếp trên `buildRuleCatalog()` và `RULE_LEGAL` tại main sau PR #867.

| Chỉ tiêu | Kết quả |
|---|---|
| Số quy tắc trong catalog | 326 |
| Trường rỗng (code, label, group, guide, topic, config, owner, assurance) | 0 |
| Nhãn trùng giữa các quy tắc | 0 |
| Hướng dẫn xử lý ngắn dưới 20 ký tự | 0 |
| Quy tắc có căn cứ pháp lý ghi trong `RULE_LEGAL` | 46 / 326 |
| Trong đó đã đọc văn bản gốc (`ORIGINAL_READ`) | 14 |
| Mã trong `RULE_LEGAL` không có trong catalog | 0 |

Ý nghĩa: catalog nhất quán về cấu trúc. Điều này KHÔNG chứng minh quy tắc đúng về pháp lý hay đúng với dữ liệu thật: 280 quy tắc chưa có căn cứ ghi nhận và chưa quy tắc nào đạt LEGAL_VERIFIED toàn phần.

## Chưa làm được (cần dữ liệu thật/đối chứng)
- Đối chứng quy tắc với hồ sơ XML thật đã giám định (chưa có tập dữ liệu ẩn danh được cấp; không đưa dữ liệu bệnh nhân vào repo).
- Áp 11 migration BHYT lên production (chưa có backup xác minh).

## Tổng hợp blocker pháp lý
1. Tiền giường: 4 mã `BED_DAILY_TURNOVER_OVER_6`, `BED_NO_CARE_DAY`, `BED_EARLY_DISCHARGE`, `BED_DELIVERY_OVER_NORM` — cần văn bản gốc CV 8216, CV 4262 và căn cứ mốc 09 giờ/định mức đẻ.
2. DM2 các mục điều kiện lâm sàng (36, 41–44, 47–48, 53–54, 59–64, 66–69) — cần danh sách ICD do tổ chức cấu hình.
3. DM2 mục 19–24, 26, 27 — cần tuổi, đợt điều trị, lịch sử người bệnh.
4. Mọi quy tắc DM2 mới: văn bản đọc từ bảng tổng hợp, chưa đối chiếu bản ký gốc.
