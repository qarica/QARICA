# Rà 1.062 chuyên đề trên Supabase sống (17/12/2026)

Nguồn: truy vấn chỉ-đọc bảng `bhyt_review_topics` (1 tổ chức, 1.062 dòng, đều `is_active`). Chỉ đếm theo cấu trúc dữ liệu; **chưa** chạy `linkTopics` (ứng viên theo từ khóa) trên toàn bộ 1.062 dòng nên chưa có phân bố COVERED/PARTIAL/CANDIDATE/NO_RULE cho cả bảng. Chưa nâng trạng thái pháp lý nào.

| Nhóm | Số | Không có mã | Thiếu cả căn cứ lẫn quy tắc GĐ | Có điều kiện nhưng cost_codes rỗng |
|---|---|---|---|---|
| (không nhóm) | 280 | 225 | 230 | 0 |
| DVKT | 195 | 127 | 107 | 0 |
| Thuốc | 160 | 86 | 11 | 0 |
| DVKT có điều kiện | 126 | 125 | 0 | **126** |
| Xét nghiệm | 99 | 36 | 11 | 0 |
| Dữ liệu | 53 | 26 | 26 | 0 |
| PTTT | 37 | 8 | 5 | 0 |
| CĐHA | 29 | 9 | 4 | 0 |
| Tiền giường (20+18) + Giường 4 | 42 | 9 | 5 | 0 |
| Tiền khám 16, VTYT 11 (2 thiếu căn cứ), nhóm nhỏ còn lại | ~43 | — | 2 | 0 |

## Kết luận có bằng chứng
1. **126/126 chuyên đề "DVKT có điều kiện" có `cost_codes` rỗng** → engine không thể thi hành (trạng thái NEEDS_DATA); cần tổ chức nạp danh sách mã điều kiện từ nguồn, không suy diễn.
2. **≥ 430 chuyên đề không có căn cứ pháp lý, quy tắc giám định lẫn căn cứ thanh toán** (MISSING_BASIS) → không được dựng quy tắc khấu trừ; chỉ ghi nhận.
3. **≥ 480 chuyên đề không có mã** → khóa chuyên đề dựa vào tên, dễ trùng; liên kết CURATED (theo mã) không áp dụng được.
4. 363 chuyên đề có `audit_rule` không rỗng — đây là tập có thể ánh xạ có căn cứ.

## Chưa làm
- Chạy `linkTopics` với catalog 399 quy tắc trên toàn bộ 1.062 dòng và rà tay ứng viên.
- Bổ sung `CURATED_LINKS` cho 363 chuyên đề có quy tắc giám định.
