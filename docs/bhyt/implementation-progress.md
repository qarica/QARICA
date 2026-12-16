# Tiến độ triển khai BHYT V2 (theo dõi tập trung)

Cập nhật 16/12/2026. Nguồn số liệu: GitHub/Vercel thực tế và `docs/bhyt/acceptance-matrix.md`. Không phải biên bản nghiệm thu; chưa có mã nào được ký duyệt pháp lý.

## Trạng thái kho mã
| Mục | Giá trị | Ghi chú |
|---|---|---|
| main | `09e078ed` (#863 P2 mục 35) | Production Vercel READY đúng commit này (kiểm 16/12) |
| 322 mã runtime trên main | CODE_DONE + TEST_PASS | Logic Hash `573eaa1be539e7f0` theo ma trận |
| PR #864 (P0 thuốc) | OPEN, không xung đột | `validate` success; Vercel preview failure chỉ do giới hạn build ("rate limited"), không phải lỗi mã. Review-only: mức LOW, tiền null. Merge bị chặn bởi bộ phân loại quyền của phiên này → cần người dùng cho phép hoặc tự bấm Squash and merge |
| PR #860, #862 | OPEN | Thay thế bởi #864; đóng sau khi #864 merge (chưa đóng) |
| PR #849 | Không còn trong danh sách PR mở | Không cần xử lý |

## P0–P6
| Nhóm | Trạng thái | Blocker / việc tiếp theo |
|---|---|---|
| P0 thuốc | CODE_DONE + TEST_PASS trên #864; chưa MERGED | Merge #864; nguồn Drive vẫn UNVERIFIED_INTERNAL_REFERENCE |
| P1 ICD/điều kiện DVKT | Một phần MERGED (#861) | Importer điều kiện phức tạp (AND/OR/ngoại lệ) chưa rà đủ |
| P2 103 chuyên đề | Ánh xạ tên (103/103) ≠ xác minh pháp lý; 27 mục có mã ứng viên, **76 mục chưa có mã** | Nguồn văn bản (thuvienphapluat.vn) trả Cloudflare "Just a moment" 403 với máy khách tự động; không vượt rào. Cần bản văn bản gốc do người dùng cung cấp hoặc kênh chính thức khác trước khi viết quy tắc |
| P3 tiền giường | Chưa rà lại ở phiên này | — |
| P4 VTYT / P5 nhân sự-thiết bị / P6 dữ liệu | Chưa làm ở phiên này | — |

## Trạng thái theo từng chuyên đề (ý nghĩa)
CODE_DONE: có mã chạy. TEST_PASS: có test. LEGAL_VERIFIED: đã đối chiếu văn bản gốc (hiện **0** mục). MERGED / PRODUCTION_READY: mã đã lên main/production; schema production chưa xác nhận lại trong phiên này.

## Việc tiếp theo (không phụ thuộc blocker)
1. Merge #864 rồi đóng #860/#862.
2. Khi có văn bản gốc: làm lần lượt nhóm A (PHCN/chỉnh hình: 18–36) → B → C → D → E → F, mỗi mục chỉ chuyển REVIEW_REQUIRED/AUTO_CHECK khi đủ nguyên văn điều kiện.
3. Áp migration BHYT còn thiếu trên production chỉ sau khi có backup xác minh (xem `DEPLOY-ROLLBACK.md`, `rollback-acl-20261214.sql`).
