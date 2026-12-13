-- Kỳ hiệu lực của giá BHYT (bổ sung tương thích ngược; KHÔNG áp lên production trước khi nghiệm thu).
-- decision_date là ngày ban hành quyết định, chưa được xác minh là ngày bắt đầu hiệu lực → KHÔNG dùng thay effective_from.
-- Cột để NULL khi chưa biết: engine xem bản ghi thiếu ngày là "không rõ", không tự bổ sung ngày giả định.
alter table public.technique_source_records add column if not exists effective_from date;
alter table public.technique_source_records add column if not exists effective_to date;
comment on column public.technique_source_records.effective_from is 'Ngày bắt đầu áp dụng mức giá/bản ghi (NULL = chưa rõ).';
comment on column public.technique_source_records.effective_to is 'Ngày hết áp dụng (NULL = chưa rõ hoặc còn hiệu lực).';
