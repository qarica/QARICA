-- Cột tên chuẩn hóa có sẵn (và chỉ mục) cho danh mục tham chiếu, để đối chiếu phạm vi hành nghề theo tên không phải chuẩn hóa lại ~28.000 dòng mỗi lần.
alter table public.technique_reference_items add column if not exists name_norm text generated always as (public.qlcl_norm_name_v1(name)) stored;
create index if not exists technique_reference_items_name_norm_idx on public.technique_reference_items(appendix, name_norm);
create index if not exists technique_reference_items_code_lower_idx on public.technique_reference_items(appendix, lower(code));

create or replace function public.qlcl_practice_scope_stats_v1()
returns table(profession text, specialty text, items bigint, matched bigint)
language sql stable security invoker set search_path = public as $$
  select s.profession, s.specialty, count(*), count(*) filter (where
    (s.tt43_code is not null and exists (select 1 from public.technique_reference_items r where r.appendix = 1 and lower(r.code) = lower(s.tt43_code)))
    or exists (select 1 from public.technique_reference_items r where r.appendix = 1 and r.name_norm = s.name_norm))
  from public.practice_scope_items s group by s.profession, s.specialty order by 1, 2;
$$;
revoke all on function public.qlcl_practice_scope_stats_v1() from public, anon, authenticated;
grant execute on function public.qlcl_practice_scope_stats_v1() to service_role;
