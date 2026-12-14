-- Lưu phạm vi kiểm tra và trạng thái từng quy tắc (PASS/FAIL/REVIEW_REQUIRED/INSUFFICIENT_DATA/REFERENCE_MISSING/NOT_APPLICABLE) THEO LÔ.
-- Cột nullable, thêm mới (không đổi dữ liệu cũ). KHÔNG áp lên production khi chưa nghiệm thu. Không chứa dữ liệu người bệnh/nhân sự: chỉ mã quy tắc, số đếm và lý do.
alter table public.bhyt_import_batches add column if not exists run_report jsonb;
comment on column public.bhyt_import_batches.run_report is 'Báo cáo phạm vi kiểm tra của lô (bhyt-run-report.ts): trạng thái từng quy tắc, thiếu tham chiếu/thiếu dữ liệu, căn cứ pháp lý. Null với lô cũ.';
