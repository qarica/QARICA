# BHYT — triển khai và hoàn tác (chuẩn bị, CHƯA thực hiện)

Trạng thái production Supabase `lqohehsggcdcpdlgdlgz` đọc bằng truy vấn metadata chỉ đọc ngày 13/12/2026:
- Đã có: 10 bảng `bhyt_*`, `bhyt_import_batches.source_file`, `bhyt_review_findings.ordering_practitioner_id`, `bhyt_reference_items.kind` gồm EQUIP_REQUIRED (migration đến `20261213000001` đã áp). `bhyt_department_codes` có đúng 15 cột như môi trường thử.
- **Chưa có** (migration trong repo chưa áp): `20261213000003` (`bhyt_review_findings.line_id`), `20261213000004` (bảng `bhyt_kcb_staff_registrations`), `20261213000005` (`bhyt_import_batches.run_report`), `20261213000006` (kind của đăng ký nhân sự), `20261213000007` (hàm `bhyt_replace_department_codes`). Code mới tương thích ngược với việc chưa áp RPC (route dự phòng); các phần dùng cột/bảng mới chỉ hoạt động sau khi áp.

## Thứ tự triển khai đề xuất (sau khi được duyệt)
1. Sao lưu (Supabase PITR/backup trước khi áp): `pg_dump` các bảng `bhyt_*`.
2. Áp lần lượt 000003 → 000007 (đều `if not exists`/`create or replace`, chạy lại an toàn — đã thử trên PostgreSQL 16 cục bộ, chạy lại không lỗi).
3. Merge PR #839 vào `main` (một lần), Vercel tự deploy.
4. Kiểm tra: `/bhyt-review` mở được; nhập một tệp GIẢ; lưu lô; xem báo cáo phạm vi.

## Hoàn tác
- Code: revert merge commit trên `main` (hoặc Vercel "Promote" bản trước).
- DB: các migration chỉ THÊM cột/bảng/hàm, không đổi dữ liệu cũ → có thể để nguyên. Nếu cần gỡ: `drop function public.bhyt_replace_department_codes(uuid, jsonb);` `alter table public.bhyt_review_findings drop column if exists line_id;` `alter table public.bhyt_import_batches drop column if exists run_report;` `drop table if exists public.bhyt_kcb_staff_registrations;` (chỉ sau khi xác nhận không có dữ liệu cần giữ).
- Dữ liệu thật hiện có (lô `062fbb38…`, 83 phát hiện) không bị chạm bởi migration nào.

## Bổ sung 12/2026 — kết quả kiểm toán bảo mật/migration (đọc-only, xem `security-migration-audit.md`)

- Ứng dụng: 19 route đều xác thực trước khi truy vấn, org lấy từ profile, mọi truy vấn có lọc org (PASS, có test `bhyt-security-routes.test.ts`).
- DB sống: RLS bật trên 10 bảng `bhyt_*`; RPC summary/by_staff là SECURITY INVOKER, không cấp EXECUTE cho anon/authenticated (PASS).
- **FAIL (trung bình)**: policy SELECT chỉ kiểm tra org, chưa kiểm `bhyt_review.view`/phạm vi khoa — cần migration mới (chưa áp) trước khi dùng nhiều người dùng cùng org.
- **FAIL (thấp)**: GRANT bảng rộng hơn cần thiết (chỉ RLS chặn).
- **BLOCKED**: chưa chứng minh cô lập 2 tổ chức bằng dữ liệu thật (live chỉ có 1 tổ chức).
- Migration chưa áp lên production: 20261213000003, 000004, 000005, 000006, 000007 — ứng dụng suy giảm có kiểm soát (probe) nhưng staff-registrations và lưu run_report cần chúng. Gộp PR cần áp 000003–000007 và xác nhận bằng đọc schema sống.
- Backup free-tier: không có PITR → chạy `supabase db dump` trước khi áp migration; rollback theo mục đảo ngược trong tài liệu kiểm toán.

## PR #839 — bổ sung ngày 14/12/2026, chưa áp Production

- Sau 20261214000001, kiểm tra đủ 11 bảng, quyền service_role, các ứng dụng đọc trực tiếp và sao lưu ACL/policy. 20261214000002 chặn truy cập bảng từ anon/authenticated kể cả khi được cấp lại SELECT. Giữ lớp chặn nếu phải quay lui ứng dụng. Không khôi phục quyền đọc rộng.
- Áp 20261214000003 trước khi phát hành API giới hạn. Thiếu RPC thì PUT trả 503 và không xóa cấu hình. Chạy thử với hai tổ chức giả, kiểm tra rollback khi trùng khóa. Nếu cần quay lui, tạm ngừng ghi giới hạn và giữ RPC cho tới khi không còn client phụ thuộc. Chỉ khi đó mới gỡ bằng `drop function public.bhyt_replace_limits(uuid,uuid,jsonb)`.
- Chỉ chạy scripts/bhyt-db/two-org-security.sql trên DB tạm biệt lập. Script có TRUNCATE và DELETE, kết thúc bằng ROLLBACK. Đã chạy 15 kiểm tra trên PGlite với auth mô phỏng. Còn phải thử PostgREST, API có xác thực, khôi phục bản sao và kiểm tra schema thật.

### Nạp quy tắc ICD và cặp dịch vụ

Áp 20261214000004 trước khi bật ghi qua API rules và rules/import. RPC thiếu sẽ trả 503. Không dùng lại luồng xóa rồi chèn. Nếu phải quay lui, ngừng ghi, giữ nguyên bảng và RPC đến khi mọi phiên bản đang chạy đã ngừng gọi hàm. Kiểm tra nguồn WORKBOOK cũ và tên từng bị cắt ở 80 ký tự trước khi nạp lại. Hệ thống giữ nguyên các nguồn đó, nếu trùng khóa thì trả 409. Đối chiếu và nạp lại từ file gốc những khoảng ICD từng bị mất phần thập phân. Migration không tự sửa dữ liệu lịch sử.

### Gửi khoa, gán khoa và cập nhật trạng thái hàng loạt

Áp migration 20261214000005 sau các migration trước và trước khi phát hành API bulk. Khi thiếu RPC, ghi trả 503 và không chuyển sang ghi từng phần. Client cũ phải tải lại để lấy mã xem trước. Mã này dùng để phát hiện thay đổi giữa hai yêu cầu. API vẫn kiểm tra quyền trên cả hai yêu cầu. RPC so khớp phiên bản từng dòng trong giao dịch. Thử thay đổi một ca, trộn tổ chức, lô tự kiểm và gán khoa đã ngừng hoạt động trên staging. Nếu quay lui hãy ngừng ghi hàng loạt, giữ hàm tới khi không còn client phụ thuộc. Không mở lại quyền trực tiếp.

Chạy kiểm tra trên DB nhúng biệt lập từ thư mục gốc của repo bằng các lệnh sau.

```bash
scratch=$(mktemp -d)
npm install --prefix "$scratch" --ignore-scripts --no-audit @electric-sql/pglite@0.6.3
cp scripts/bhyt-db/run-isolated.mjs "$scratch/"
node "$scratch/run-isolated.mjs"
```

Script không kết nối Supabase. Nó tạo bảng phụ trợ mô phỏng, chạy hai lượt migration BHYT, sao lưu và khôi phục schema rồi chạy kiểm tra hai tổ chức bằng dữ liệu giả. Chưa kiểm chứng khôi phục dữ liệu sản xuất, tài khoản Supabase thật hay chính sách của các bảng bên ngoài BHYT.
