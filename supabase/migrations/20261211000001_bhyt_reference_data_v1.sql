-- Dữ liệu tham chiếu của tổ chức cho rà soát BHYT (cấu hình theo tổ chức, không viết cứng theo bệnh viện/năm):
--   HOSPITAL_PROFILE (hạng bệnh viện), DRUG_CATALOG / VTYT_CATALOG (danh mục thuốc, VTYT của cơ sở), EQUIPMENT (danh mục thiết bị/mã máy),
--   FILM_STOCK (báo cáo xuất nhập tồn phim theo tháng), STAFF_OTHER_SITE (nhân viên y tế đăng ký làm việc nơi khác).
-- Thông tin riêng của từng loại nằm ở cột attrs (jsonb); nạp bằng màn "Dữ liệu tham chiếu" của Rà soát BHYT.
create table if not exists public.bhyt_reference_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  kind text not null check (kind in ('HOSPITAL_PROFILE','DRUG_CATALOG','VTYT_CATALOG','EQUIPMENT','FILM_STOCK','STAFF_OTHER_SITE')),
  code text,
  name text,
  name_key text,
  period text,
  valid_from date,
  valid_to date,
  attrs jsonb not null default '{}'::jsonb,
  source_ref text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint bhyt_reference_items_target_chk check (code is not null or name_key is not null or period is not null)
);
create unique index if not exists bhyt_reference_items_uidx on public.bhyt_reference_items
  (organization_id, kind, lower(coalesce(code, '')), coalesce(name_key, ''), coalesce(period, ''), coalesce(valid_from, date '0001-01-01'));
create index if not exists bhyt_reference_items_kind_idx on public.bhyt_reference_items (organization_id, kind);
alter table public.bhyt_reference_items enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_reference_items;
create policy qlcl_authenticated_select on public.bhyt_reference_items for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
