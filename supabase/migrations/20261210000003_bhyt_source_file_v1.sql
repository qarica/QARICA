-- Tên file nguồn đã tải lên sinh ra ca (để truy lại ca đến từ file nào). Ca nhập trước đây không có tên file (null).
alter table public.bhyt_review_findings add column if not exists source_file text check (source_file is null or char_length(source_file) <= 200);
