-- Phạm vi hành nghề theo TT 32/2023/TT-BYT (Phụ lục V–XVIII): danh mục kỹ thuật của từng chức danh/chuyên khoa (dữ liệu dùng chung, SYSTEM_ADMIN nhập),
-- cấu hình phạm vi theo khoa/phòng và theo hồ sơ bác sĩ của từng tổ chức, và hàm kiểm tra kỹ thuật có nằm trong phạm vi hay không.
create or replace function public.qlcl_norm_name_v1(t text) returns text language sql immutable set search_path = public as $$
  select btrim(regexp_replace(replace(regexp_replace(lower(normalize(coalesce(t, ''), NFD)), '[̀-ͯ]', '', 'g'), 'đ', 'd'), '[^a-z0-9]+', ' ', 'g'));
$$;

create table if not exists public.practice_scope_items (
  id uuid primary key default gen_random_uuid(),
  profession text not null,
  specialty text not null default '',
  appendix text not null,
  tt43_code text,
  name text not null,
  name_norm text not null,
  level text,
  flags text,
  created_at timestamptz not null default now()
);
create unique index if not exists practice_scope_items_uq on public.practice_scope_items(profession, specialty, coalesce(tt43_code, ''), name_norm);
create index if not exists practice_scope_items_code_idx on public.practice_scope_items(lower(tt43_code)) where tt43_code is not null;
create index if not exists practice_scope_items_name_idx on public.practice_scope_items(name_norm);
alter table public.practice_scope_items enable row level security;
drop policy if exists qlcl_authenticated_select on public.practice_scope_items;
create policy qlcl_authenticated_select on public.practice_scope_items for select to authenticated using (true);

create or replace function public.qlcl_practice_scope_upsert_v1(p_rows jsonb)
returns table(inserted bigint, updated bigint)
language sql security invoker set search_path = public as $$
  with src as (
    select distinct on (btrim(r->>'profession'), coalesce(btrim(r->>'specialty'), ''), coalesce(nullif(btrim(r->>'tt43_code'), ''), ''), btrim(r->>'name_norm'))
      btrim(r->>'profession') as profession, coalesce(btrim(r->>'specialty'), '') as specialty, btrim(r->>'appendix') as appendix,
      nullif(btrim(r->>'tt43_code'), '') as tt43_code, btrim(r->>'name') as name, btrim(r->>'name_norm') as name_norm,
      nullif(btrim(r->>'level'), '') as level, nullif(btrim(r->>'flags'), '') as flags
    from jsonb_array_elements(p_rows) r
    where btrim(coalesce(r->>'profession', '')) <> '' and btrim(coalesce(r->>'name_norm', '')) <> ''
  ), up as (
    insert into public.practice_scope_items(profession, specialty, appendix, tt43_code, name, name_norm, level, flags)
    select profession, specialty, appendix, tt43_code, name, name_norm, level, flags from src
    on conflict (profession, specialty, coalesce(tt43_code, ''), name_norm) do update set name = excluded.name, level = excluded.level, flags = excluded.flags
    returning (xmax = 0) as is_insert
  )
  select count(*) filter (where is_insert), count(*) filter (where not is_insert) from up;
$$;
revoke all on function public.qlcl_practice_scope_upsert_v1(jsonb) from public, anon, authenticated;
grant execute on function public.qlcl_practice_scope_upsert_v1(jsonb) to service_role;

-- Cấu hình theo tổ chức: phạm vi mặc định của khoa/phòng (có thể nhiều chức danh/chuyên khoa) và phạm vi hành nghề của từng hồ sơ.
create table if not exists public.department_practice_scopes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  department_id uuid not null references public.departments(id) on delete cascade,
  profession text not null,
  specialty text not null default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (department_id, profession, specialty)
);
alter table public.department_practice_scopes enable row level security;
drop policy if exists qlcl_authenticated_select on public.department_practice_scopes;
create policy qlcl_authenticated_select on public.department_practice_scopes for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

alter table public.practitioner_credentials add column if not exists practice_profession text;
alter table public.practitioner_credentials add column if not exists practice_specialties text[] not null default '{}';

-- Kiểm tra phạm vi: IN_SCOPE / OUT_OF_SCOPE / NO_DATA (chưa nhập danh mục TT32 của chức danh) / NO_SCOPE_CONFIG (hồ sơ và khoa chưa cấu hình).
-- Khớp kỹ thuật theo mã TT43 (= mã Phụ lục 1 TT23) hoặc, nếu danh mục chỉ có tên, theo tên đã chuẩn hóa.
create or replace function public.qlcl_practice_scope_check_v1(p_organization_id uuid, p_credential_id uuid, p_technique_ids uuid[])
returns table(technique_id uuid, status text)
language sql stable security invoker set search_path = public as $$
  with c as (select department_id, practice_profession, practice_specialties from public.practitioner_credentials where id = p_credential_id and organization_id = p_organization_id),
  pairs as (
    select c.practice_profession as profession, coalesce(nullif(s, ''), '') as specialty from c
      left join lateral unnest(case when cardinality(c.practice_specialties) > 0 then c.practice_specialties else array[''] end) s on true
      where c.practice_profession is not null
    union
    select 'BS_DA_KHOA', '' from c where c.practice_profession = 'BS_CHUYEN_KHOA'
    union
    select d.profession, d.specialty from c join public.department_practice_scopes d on d.department_id = c.department_id where c.practice_profession is null
  ),
  t as (
    select i.id, i.code, public.qlcl_norm_name_v1(i.name) as n1, public.qlcl_norm_name_v1(r.name) as n2
    from public.technique_catalog_items i
    left join public.technique_reference_items r on r.appendix = 1 and lower(r.code) = lower(i.code)
    where i.organization_id = p_organization_id and i.id = any(p_technique_ids)
  )
  select t.id,
    case
      when not exists (select 1 from pairs) then 'NO_SCOPE_CONFIG'
      when not exists (select 1 from public.practice_scope_items s join pairs p on p.profession = s.profession) then 'NO_DATA'
      when exists (
        select 1 from public.practice_scope_items s join pairs p on p.profession = s.profession and (p.specialty = '' or p.specialty = s.specialty or s.specialty = '')
        where (s.tt43_code is not null and lower(s.tt43_code) = lower(t.code)) or s.name_norm = t.n1 or s.name_norm = t.n2
      ) then 'IN_SCOPE'
      else 'OUT_OF_SCOPE'
    end
  from t;
$$;
revoke all on function public.qlcl_practice_scope_check_v1(uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.qlcl_practice_scope_check_v1(uuid, uuid, uuid[]) to service_role;

-- Thống kê danh mục: số mục theo chức danh/chuyên khoa và tỷ lệ khớp Phụ lục 1 TT23 (theo mã TT43 hoặc tên).
create or replace function public.qlcl_practice_scope_stats_v1()
returns table(profession text, specialty text, items bigint, matched bigint)
language sql stable security invoker set search_path = public as $$
  with pl1 as (select lower(code) as code, public.qlcl_norm_name_v1(name) as n from public.technique_reference_items where appendix = 1)
  select s.profession, s.specialty, count(*), count(*) filter (where exists (select 1 from pl1 where (s.tt43_code is not null and pl1.code = lower(s.tt43_code)) or pl1.n = s.name_norm))
  from public.practice_scope_items s group by s.profession, s.specialty order by 1, 2;
$$;
revoke all on function public.qlcl_practice_scope_stats_v1() from public, anon, authenticated;
grant execute on function public.qlcl_practice_scope_stats_v1() to service_role;
