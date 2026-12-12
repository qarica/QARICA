-- Thêm loại lô "BHXH gửi trước (chuẩn bị giám định)": danh sách BHXH báo trước, chưa phải khoản bị nêu chính thức.
-- Không cộng vào tiền theo quý/chuyên đề/tổng hợp bác sĩ (xử lý ở mã ứng dụng, COUNTS_TOWARD_TOTAL).
alter table public.bhyt_import_batches drop constraint if exists bhyt_import_batches_kind_check;
alter table public.bhyt_import_batches add constraint bhyt_import_batches_kind_check
  check (kind in ('SELF_CHECK','PRE_NOTICE','TOPIC','QUARTERLY','INSPECTION','OTHER'));
