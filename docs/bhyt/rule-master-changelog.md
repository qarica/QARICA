# Lịch sử thay đổi bộ quy tắc (Rule Master)

| Ngày | Số quy tắc | Thay đổi | Lý do / căn cứ |
|---|---|---|---|
| 2026-12-13 (trước) | 238 | Bộ gốc theo kiểm toán `rule-audit-238.md` | — |
| 2026-12-13 | 239 | **Thêm** `BED_MULTI_DEPT_DAY_OVER` | Thiếu quy tắc ngày giường nhiều khoa: TT 39/2024/TT-BYT Điều 4c khoản 2; QĐ 3556 TYLE_TT_DV |
| 2026-12-13 | 242 | **Thêm** `REF_STAFF_NOT_BHYT_REGISTERED`, `REF_STAFF_REG_DEPT_MISMATCH`, `REF_STAFF_REG_TIME_OUTSIDE` | Kiểm tra đăng ký KCB BHYT theo khoa/khung giờ/thứ từ danh sách nhân sự nạp vào; căn cứ pháp lý của việc đăng ký CHƯA đối chiếu (ghi "chưa xác minh") |
| 2026-12-13 | 242 | **Sửa** `DQ_ZERO_TREAT_DAYS`, `DQ_TREAT_DAYS_MISMATCH` | SO_NGAY_DTRI theo từng loại KCB và theo chuẩn dữ liệu (3176 / 3556); loại 01/07/09 chuẩn = 0; loại 05/08 không so với khoảng ngày |
| 2026-12-13 | 242 | **Sửa** `BED_FOLDING_FULL_PRICE`, `BED_OVER_CAPACITY` | Không mặc định 100% khi thiếu tỷ lệ; công suất theo kỳ hiệu lực của số giường |
| 2026-12-13 | 242 | **Sửa** nhận diện dòng ngày giường (`isBedDayLine`) | Bỏ mẫu mã dịch vụ `K01.xx` (riêng một cơ sở); dùng MA_NHOM 14/15/16 |
| 2026-12-13 | 243 | **Thêm** `BED_SURGICAL_PRICE_OVER_10_DAYS` | TT 39/2024 Điều 4c khoản 3 (giá giường ngoại khoa tối đa 10 ngày sau phẫu thuật). PARTIAL: cách đếm ngày 11 không nêu rõ; nhận diện phẫu thuật theo MA_NHOM 8 (nguồn thứ cấp) |
| 2026-12-13 | 243 | **Sửa** `BED_MULTI_DEPT_DAY_OVER` | ≥ 3 khoa: chỉ khoa nằm > 4 giờ xét giá cao nhất/thấp nhất; thiếu giờ → chặn dưới chắc chắn, không tính tiền khi chưa đủ điều kiện |
| 2026-12-13 | 243 | **Sửa** `REF_STAFF_*` | Dùng thời điểm THỰC HIỆN (NGAY_TH_YL), không dùng giờ chỉ định; chỉ kết luận khi danh sách khai là ĐẦY ĐỦ (thiếu tên ≠ chưa đăng ký); ngoại lệ trực/tăng cường/luân chuyển do bệnh viện khai |
| 2026-12-13 | 243 | **Sửa** phạm vi liên người bệnh | `ADMIN_EXAM_OVER_65_PER_DESK` được coi là liên người bệnh (trước đây chỉ đúng khi cả file trong một lô); phân vùng theo giường/khoa/bàn khám/ngày |

Không xóa quy tắc nào. Quy tắc có căn cứ đã đối chiếu văn bản gốc: xem `src/lib/bhyt-rule-legal.ts` (9/243 tại thời điểm này).
