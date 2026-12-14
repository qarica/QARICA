# Quyết định phát hành BHYT V2 (phạm vi đóng băng)

**Phạm vi V2 = 309 quy tắc hiện có.** Mọi chuyên đề thiếu nguồn/chưa xác minh (xem `bhyt-topic-rule-map.ts`: PARTIAL 7, CONFIG_* 23, NEEDS_REFERENCE 14) chuyển sang backlog V2.1, không chặn phát hành. Không có chuyên đề nào được nâng lên VERIFIED khi chưa đối chiếu văn bản gốc.

**Nguyên tắc đầu ra:** quy tắc chưa có căn cứ pháp lý VERIFIED chỉ là *cảnh báo cần đối chiếu* (trạng thái pháp lý hiển thị theo từng quy tắc trong báo cáo lần chạy); không có kết luận xuất toán tự động.

## Đã kiểm
- tsc / lint (0 lỗi) / vitest / build: xanh tại clone độc lập (xem IMPLEMENTATION_LOG).
- Công thức tiền: `lineAmount` nhận biết cơ sở giá BH/BV, không mặc định số lượng, hữu hạn.
- INSURER + V2 cùng lô: ca đếm một lần theo mã ca; tiền của finding `BHXH_*` thuộc ca V2 đã cảnh báo tách ra `insurer_overlap_amount` (không cộng lại). Test: `bhyt-report.test.ts`.
- Bảo mật smoke (bản build chạy local, chưa đăng nhập): `/bhyt-review` → chuyển `/login`, không lỗi JS; GET/POST `/api/bhyt-review*` → 401.
- Migration trên Postgres 16 cô lập: `scripts/bhyt-rpc-local-test.sh` (33 assertion, 120 RPC đồng thời, restore giống nội dung, từ chối host không phải local).
- Rollback: `docs/bhyt/DEPLOY-ROLLBACK.md` (sao lưu trước, kiểm bằng pg_dump/restore trong script trên).

## Chưa kiểm được (nêu rõ, không giả định)
- E2E có đăng nhập trên Preview/Supabase cô lập: KHÔNG làm được ở đây (không có môi trường staging; production cấm ghi; tài khoản test bị khóa). Vercel Preview của PR báo `failure` do `build-rate-limit` của gói Vercel (không phải lỗi mã; CI `validate` xanh).
- Giao diện: chỉ có test render SSR sáu trạng thái; chưa có thao tác người dùng thật.
