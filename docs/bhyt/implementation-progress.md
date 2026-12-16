# Tiến độ triển khai BHYT V2 (theo dõi tập trung)

Cập nhật 16/12/2026. Nguồn số liệu: GitHub/Vercel thực tế và `docs/bhyt/acceptance-matrix.md`. Không phải biên bản nghiệm thu; chưa có mã nào được ký duyệt pháp lý.

## Trạng thái kho mã
| Mục | Giá trị | Ghi chú |
|---|---|---|
| main (commit merge #866) | `08d31808` | Quality Gate trên commit merge PASS (run 49788131264; 506 file/3843 test pass); Vercel build-rate-limit. Production READY gần nhất theo ghi nhận trước đó: `09e078ed` (#863), chưa xác minh lại. |
| 326 mã catalog trên commit merge #866 | CODE_DONE + TEST_PASS | Quality Gate trên commit merge PASS (run 49788131264; 506 file/3843 test pass) |
| PR #864 (P0 thuốc) | MERGED (16/12) | Review-only: mức LOW, tiền null; không dùng số catalog lịch sử làm số hiện tại |
| PR #860, #862 | CLOSED (16/12) | Thay thế bởi #864; đã so sánh nội dung BHYT riêng đã có trên main; không xóa nhánh |
| PR #849 | Không còn trong danh sách PR mở | Không cần xử lý |

## P0–P6
| Nhóm | Trạng thái | Blocker / việc tiếp theo |
|---|---|---|
| P0 thuốc | CODE_DONE + TEST_PASS + MERGED; chưa PRODUCTION_READY | Xác nhận deploy main mới nhất; nguồn Drive vẫn UNVERIFIED_INTERNAL_REFERENCE |
| P1 ICD/điều kiện DVKT | Một phần MERGED (#861) | Importer điều kiện phức tạp (AND/OR/ngoại lệ) chưa rà đủ |
| P2 103 chuyên đề | Ánh xạ tên (103/103) ≠ xác minh pháp lý; 35 mục có mã ứng viên, **68 mục chưa có mã** | Nguồn văn bản (thuvienphapluat.vn) trả Cloudflare "Just a moment" 403 với máy khách tự động; không vượt rào. Cần bản văn bản gốc do người dùng cung cấp hoặc kênh chính thức khác trước khi viết quy tắc |
| P3 tiền giường | Chưa rà lại ở phiên này | — |
| P4 VTYT / P5 nhân sự-thiết bị / P6 dữ liệu | Chưa làm ở phiên này | — |

## Trạng thái theo từng chuyên đề (ý nghĩa)
CODE_DONE: có mã chạy. TEST_PASS: có test. LEGAL_VERIFIED: đã đối chiếu văn bản gốc (hiện **0** mục). MERGED / PRODUCTION_READY: mã đã lên main/production; schema production chưa xác nhận lại trong phiên này.

## Việc tiếp theo (không phụ thuộc blocker)
1. Xác nhận CI và triển khai commit main mới nhất khi Vercel hết giới hạn.
2. Khi có văn bản gốc: làm lần lượt nhóm A (PHCN/chỉnh hình: 18–36) → B → C → D → E → F, mỗi mục chỉ chuyển REVIEW_REQUIRED/AUTO_CHECK khi đủ nguyên văn điều kiện.
3. Áp migration BHYT còn thiếu trên production chỉ sau khi có backup xác minh (xem `DEPLOY-ROLLBACK.md`, `rollback-acl-20261214.sql`).

## Cập nhật 16/12/2026 — P2 nhóm A, đợt 1 (PR #866)
- Trạng thái: CODE_DONE + TEST_PASS (tsc 0, lint 0 lỗi, vitest 506 file/3842 test pass (trước merge), build OK, clone độc lập vclone110, CI validate success). MERGED (squash #866, main `08d31808`, 16/12/2026). Quality Gate trên commit merge PASS (run 49788131264; 506 file/3843 test pass); Vercel báo build-rate-limit, production chưa xác nhận. Chưa LEGAL_VERIFIED, chưa DATA_VERIFIED.
- Thêm 3 quy tắc review-only (LOW, tiền null) cho DM2 mục 25, 28–29, 30–34: đếm số lần trong một ca, không suy ra "lần đầu".
- Căn cứ chữ: bảng tổng hợp DVKT có điều kiện của đơn vị (Drive); chưa đối chiếu bản ký gốc → PARTIAL.
- Đã lùi lại có chủ đích: mục 19–24, 26 (cần tuổi/đợt/lịch sử), 27 (đợt điều trị ≠ lượt KCB), 52 (Doppler: nhiều hệ mạch hợp lệ cùng ca).
- Catalog tại thời điểm kiểm thử trước merge: 326 quy tắc.
