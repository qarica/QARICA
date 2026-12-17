-- Bảng sao lưu giá trị cũ trước khi chuẩn hóa thư viện chuyên đề (V-21, 17/12/2026). Additive, idempotent.
-- Dữ liệu sao lưu được ghi trực tiếp khi áp dụng lên Supabase sống; file này chỉ khai báo cấu trúc để môi trường mới có cùng schema.
create table if not exists bhyt_topic_normalize_backup_20261217 (
  id bigserial primary key,
  topic_id uuid not null,
  field text not null,
  old_value text,
  batch text not null default 'V-21',
  taken_at timestamptz not null default now()
);
alter table bhyt_topic_normalize_backup_20261217 enable row level security;
comment on table bhyt_topic_normalize_backup_20261217 is 'Giá trị cũ của group_name/is_active/cost_codes/audit_rule trước khi chuẩn hóa chuyên đề V-21; chỉ service role truy cập (RLS bật, không policy).';
