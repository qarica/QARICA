-- Định danh dòng chi phí nguồn ổn định cho phát hiện rà soát BHYT.
-- Lý do: chỉ mục duy nhất cũ (batch, case_ref, rule_code, item_code, review_date) gộp nhầm HAI dòng chi phí độc lập
-- cùng MA_LK + mã dịch vụ + ngày. line_id = số dòng gốc trong file + dấu vân tay nội dung (do trình duyệt gắn trước khi chia lô).
-- KHÔNG chạy lên production khi chưa nghiệm thu. Cột nullable; dòng cũ (line_id null) giữ ngữ nghĩa khóa cũ qua COALESCE.
alter table public.bhyt_review_findings add column if not exists line_id text;
comment on column public.bhyt_review_findings.line_id is 'Định danh ổn định của dòng chi phí nguồn (R<sheet.dòng>-<hash>); null với phát hiện cũ hoặc cấp ca.';
create unique index if not exists bhyt_review_import_batch_line_uidx
  on public.bhyt_review_findings (batch_id, lower(case_ref), rule_code, coalesce(line_id, coalesce(lower(item_code), '')), review_date)
  where source = 'IMPORT';
drop index if exists public.bhyt_review_import_batch_uidx;
