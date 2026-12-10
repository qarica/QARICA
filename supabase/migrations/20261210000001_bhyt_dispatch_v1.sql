-- Gửi ca về khoa kèm hạn trả lời: ngày gửi, người gửi, hạn. Chỉ thêm cột, không đổi dữ liệu cũ.
alter table public.bhyt_review_findings add column if not exists sent_at timestamptz;
alter table public.bhyt_review_findings add column if not exists sent_by uuid references auth.users(id);
alter table public.bhyt_review_findings add column if not exists due_date date;
create index if not exists bhyt_review_due_idx on public.bhyt_review_findings(organization_id, due_date) where status = 'OPEN' and due_date is not null;
