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
