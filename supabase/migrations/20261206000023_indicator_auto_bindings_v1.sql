-- Gắn một phân công chỉ số với nguồn tự tính từ dữ liệu QARICA (khóa nguồn do code định nghĩa trong indicator-auto-sources.ts).
-- Giá trị tự tính vẫn đi qua RPC lưu kỳ đo hiện có (DRAFT) rồi người thu thập gửi và người có quyền xác minh như chỉ số nhập tay; không tạo nguồn dữ liệu thứ hai.
create table if not exists public.indicator_auto_bindings (
  id uuid primary key default gen_random_uuid(),
  indicator_assignment_id uuid not null unique references public.indicator_assignments(id) on delete cascade,
  source_key text not null check (char_length(btrim(source_key)) between 1 and 80),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Chỉ truy cập qua API (service role); không mở select trực tiếp cho người dùng.
alter table public.indicator_auto_bindings enable row level security;
