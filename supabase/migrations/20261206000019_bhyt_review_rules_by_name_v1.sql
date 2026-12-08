-- Mở rộng quy tắc rà soát: khóa theo tên dịch vụ (khi file HIS/quy tắc không có mã), có cả ICD chỉ định (ALLOW) và chống chỉ định (DENY).
-- icd_prefix là tiền tố ICD (vd J96) hoặc khoảng 3 ký tự dạng C00~C97. Quy tắc nạp từ file (source_ref không rỗng) tách khỏi quy tắc khai tay.
alter table public.bhyt_review_rules alter column item_code drop not null;
alter table public.bhyt_review_rules add column if not exists rule_type text not null default 'ALLOW' check (rule_type in ('ALLOW','DENY'));
alter table public.bhyt_review_rules add column if not exists item_name text;
alter table public.bhyt_review_rules add column if not exists item_name_key text;
alter table public.bhyt_review_rules add column if not exists source_ref text;
alter table public.bhyt_review_rules add column if not exists basis text;
alter table public.bhyt_review_rules drop constraint if exists bhyt_review_rules_organization_id_item_code_icd_prefix_key;
alter table public.bhyt_review_rules drop constraint if exists bhyt_review_rules_target_chk;
alter table public.bhyt_review_rules add constraint bhyt_review_rules_target_chk check (item_code is not null or item_name_key is not null);
create unique index if not exists bhyt_review_rules_uidx on public.bhyt_review_rules(organization_id, coalesce(lower(item_code), ''), coalesce(item_name_key, ''), rule_type, icd_prefix);
create index if not exists bhyt_review_rules_name_idx on public.bhyt_review_rules(organization_id, item_name_key) where item_name_key is not null;
