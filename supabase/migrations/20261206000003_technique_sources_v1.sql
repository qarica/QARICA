-- Đối chiếu danh mục kỹ thuật theo Thông tư 23/2024/TT-BYT (Phụ lục 1 = danh mục cũ, Phụ lục 2 = danh mục mới)
-- với 3 nguồn của từng bệnh viện: BYT đã phê duyệt, đã áp cổng giám định BHYT, đã tạo trên HIS (kèm giá BHYT/viện phí).
-- Danh mục tham chiếu TT23 là dữ liệu dùng chung (không theo tổ chức); 3 nguồn còn lại theo tổ chức. Không có dữ liệu nào nhúng sẵn trong code.

create table if not exists public.technique_reference_items (
  id uuid primary key default gen_random_uuid(),
  appendix smallint not null check (appendix in (1, 2)),
  code text not null,
  name text not null,
  chapter text,
  technique_class text,
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists technique_reference_items_code_uq on public.technique_reference_items(appendix, lower(code));
create index if not exists technique_reference_items_chapter_idx on public.technique_reference_items(appendix, chapter);

-- Ánh xạ mã Phụ lục 1 -> mã Phụ lục 2 (một mã cũ có thể ứng với nhiều mã mới và ngược lại).
create table if not exists public.technique_reference_mappings (
  id uuid primary key default gen_random_uuid(),
  pl1_id uuid not null references public.technique_reference_items(id) on delete cascade,
  pl2_id uuid not null references public.technique_reference_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (pl1_id, pl2_id)
);
create index if not exists technique_reference_mappings_pl2_idx on public.technique_reference_mappings(pl2_id);

create table if not exists public.technique_source_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  source text not null check (source in ('BYT_APPROVED', 'BHYT_PORTAL', 'HIS')),
  code text not null,
  name text,
  ref_code text,
  price_bhyt numeric(14,2),
  price_fee numeric(14,2),
  decision_ref text,
  decision_date date,
  department_name text,
  imported_by uuid references auth.users(id),
  imported_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists technique_source_records_code_uq on public.technique_source_records(organization_id, source, lower(code));
create index if not exists technique_source_records_ref_idx on public.technique_source_records(organization_id, source, lower(ref_code));

alter table public.technique_reference_items enable row level security;
alter table public.technique_reference_mappings enable row level security;
alter table public.technique_source_records enable row level security;
drop policy if exists qlcl_authenticated_select on public.technique_reference_items;
create policy qlcl_authenticated_select on public.technique_reference_items for select to authenticated using (true);
drop policy if exists qlcl_authenticated_select on public.technique_reference_mappings;
create policy qlcl_authenticated_select on public.technique_reference_mappings for select to authenticated using (true);
drop policy if exists qlcl_authenticated_select on public.technique_source_records;
create policy qlcl_authenticated_select on public.technique_source_records for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

insert into public.permissions(code,name,description,module,is_active) values
('technique_reference.manage','Quản lý danh mục tham chiếu TT23','Import Phụ lục 1/2 Thông tư 23/2024/TT-BYT và ánh xạ mã cũ - mới; dữ liệu dùng chung cho mọi tổ chức.','technique_catalog',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,module=excluded.module,is_active=true;
insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r join public.permissions p on p.code='technique_reference.manage' where r.code='SYSTEM_ADMIN'
on conflict(role_id,permission_id) do nothing;

-- Gắn mỗi dòng nguồn với mã TT23 (Phụ lục 2 ưu tiên; mã Phụ lục 1 đi qua ánh xạ). Khóa so sánh k: id Phụ lục 2 nếu xác định được, ngược lại mã thô.
create or replace function public.qlcl_technique_resolved_v1(p_organization_id uuid)
returns table(record_id uuid, source text, k text, pl2_id uuid, matched_appendix smallint)
language sql stable security invoker set search_path = public as $$
  with s as (
    select r.id, r.source, lower(btrim(coalesce(nullif(btrim(r.ref_code), ''), r.code))) as key
    from public.technique_source_records r where r.organization_id = p_organization_id
  ), m2 as (
    select s.id, s.source, s.key, i.id as pl2 from s join public.technique_reference_items i on i.appendix = 2 and lower(i.code) = s.key
  ), m1 as (
    select s.id, s.source, s.key, i.id as pl1 from s join public.technique_reference_items i on i.appendix = 1 and lower(i.code) = s.key
    where not exists (select 1 from m2 where m2.id = s.id)
  )
  select m2.id, m2.source, m2.pl2::text, m2.pl2, 2::smallint from m2
  union all
  select m1.id, m1.source, coalesce(mp.pl2_id::text, 'raw:' || m1.key), mp.pl2_id, 1::smallint
  from m1 left join public.technique_reference_mappings mp on mp.pl1_id = m1.pl1
  union all
  select s.id, s.source, 'raw:' || s.key, null::uuid, null::smallint from s
  where not exists (select 1 from m2 where m2.id = s.id) and not exists (select 1 from m1 where m1.id = s.id);
$$;

-- Tổng hợp tỷ lệ phủ giữa các nguồn.
create or replace function public.qlcl_technique_compare_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with res as (select * from public.qlcl_technique_resolved_v1(p_organization_id)),
  rec as (select * from public.technique_source_records where organization_id = p_organization_id),
  his as (select r.* from rec r where r.source = 'HIS'),
  hres as (select * from res where source = 'HIS')
  select jsonb_build_object(
    'pl1_total', (select count(*) from public.technique_reference_items where appendix = 1),
    'pl2_total', (select count(*) from public.technique_reference_items where appendix = 2),
    'pl1_mapped', (select count(distinct pl1_id) from public.technique_reference_mappings),
    'his_total', (select count(*) from his),
    'byt_total', (select count(*) from rec where source = 'BYT_APPROVED'),
    'portal_total', (select count(*) from rec where source = 'BHYT_PORTAL'),
    'pl2_in_his', (select count(distinct pl2_id) from res where source = 'HIS' and pl2_id is not null),
    'pl2_in_byt', (select count(distinct pl2_id) from res where source = 'BYT_APPROVED' and pl2_id is not null),
    'pl2_in_portal', (select count(distinct pl2_id) from res where source = 'BHYT_PORTAL' and pl2_id is not null),
    'his_on_pl2', (select count(distinct record_id) from hres where matched_appendix = 2 or (matched_appendix = 1 and pl2_id is not null)),
    'his_pl1_unmapped', (select count(distinct record_id) from hres where matched_appendix = 1 and pl2_id is null),
    'his_unmatched', (select count(distinct record_id) from hres where matched_appendix is null),
    'his_in_byt', (select count(distinct h.record_id) from hres h where exists (select 1 from res b where b.source = 'BYT_APPROVED' and b.k = h.k)),
    'his_in_portal', (select count(distinct h.record_id) from hres h where exists (select 1 from res b where b.source = 'BHYT_PORTAL' and b.k = h.k)),
    'his_missing_bhyt_price', (select count(*) from his where coalesce(price_bhyt, 0) <= 0),
    'his_missing_fee_price', (select count(*) from his where coalesce(price_fee, 0) <= 0),
    'his_fee_below_bhyt', (select count(*) from his where coalesce(price_fee, 0) > 0 and coalesce(price_bhyt, 0) > 0 and price_fee < price_bhyt)
  );
$$;

-- Từng dòng HIS kèm cờ đối chiếu, để lọc/phân trang/xuất danh sách cần xử lý.
create or replace function public.qlcl_technique_his_rows_v1(p_organization_id uuid)
returns table(id uuid, code text, name text, ref_code text, price_bhyt numeric, price_fee numeric, department_name text,
  matched_appendix smallint, tt23_codes text, in_byt boolean, in_portal boolean, missing_price boolean, fee_below_bhyt boolean)
language sql stable security invoker set search_path = public as $$
  with res as (select * from public.qlcl_technique_resolved_v1(p_organization_id))
  select h.id, h.code, h.name, h.ref_code, h.price_bhyt, h.price_fee, h.department_name,
    (select min(r.matched_appendix) from res r where r.record_id = h.id),
    (select string_agg(distinct i.code, ', ') from res r join public.technique_reference_items i on i.id = r.pl2_id where r.record_id = h.id),
    exists (select 1 from res a join res b on b.source = 'BYT_APPROVED' and b.k = a.k where a.record_id = h.id),
    exists (select 1 from res a join res b on b.source = 'BHYT_PORTAL' and b.k = a.k where a.record_id = h.id),
    (coalesce(h.price_bhyt, 0) <= 0 or coalesce(h.price_fee, 0) <= 0),
    (coalesce(h.price_fee, 0) > 0 and coalesce(h.price_bhyt, 0) > 0 and h.price_fee < h.price_bhyt)
  from public.technique_source_records h
  where h.organization_id = p_organization_id and h.source = 'HIS';
$$;

revoke all on function public.qlcl_technique_resolved_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_compare_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_his_rows_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_resolved_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_compare_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_his_rows_v1(uuid) to service_role;
