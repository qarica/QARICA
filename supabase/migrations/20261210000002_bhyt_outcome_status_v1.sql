-- Giữ kết cục thật của ca (đã điều chỉnh / bị xuất toán / đã giải trình) khi ca sau đó được đóng, để báo cáo không mất dữ liệu.
alter table public.bhyt_review_findings add column if not exists outcome_status text check (outcome_status in ('EXPLAINED','CORRECTED','REJECTED'));
update public.bhyt_review_findings set outcome_status = status where status in ('EXPLAINED','CORRECTED','REJECTED') and outcome_status is null;
