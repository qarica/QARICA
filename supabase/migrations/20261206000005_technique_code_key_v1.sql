-- Khóa so sánh mã kỹ thuật: danh mục BV viết mã kiểu TT43/2013 "chương.số" (vd 1.2), Cổng GĐBHYT dùng mã tương đương
-- "CC.NNNN.XXXX" (vd 01.0002.1778; cụm thứ 3 chỉ là biến thể giá). Chuẩn hóa mọi dạng về hai cụm đầu "CC.NNNN".
create or replace function public.qlcl_technique_key_v1(p_code text)
returns text language sql immutable set search_path = public as $$
  select case
    when c ~ '^\d{1,2}\.\d{1,5}$' then lpad(split_part(c, '.', 1), 2, '0') || '.' || lpad(split_part(c, '.', 2), 4, '0')
    when c ~ '^\d{1,2}\.\d{1,5}\.\w+$' then lpad(split_part(c, '.', 1), 2, '0') || '.' || lpad(split_part(c, '.', 2), 4, '0')
    else c
  end
  from (select lower(btrim(coalesce(p_code, ''))) as c) t;
$$;

create or replace function public.qlcl_technique_resolved_v1(p_organization_id uuid)
returns table(record_id uuid, source text, k text, pl2_id uuid, matched_appendix smallint)
language sql stable security invoker set search_path = public as $$
  with s as (
    select r.id, r.source, public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) as key
    from public.technique_source_records r where r.organization_id = p_organization_id
  ), m2 as (
    select s.id, s.source, s.key, i.id as pl2 from s join public.technique_reference_items i on i.appendix = 2 and public.qlcl_technique_key_v1(i.code) = s.key
  ), m1 as (
    select s.id, s.source, s.key, i.id as pl1 from s join public.technique_reference_items i on i.appendix = 1 and public.qlcl_technique_key_v1(i.code) = s.key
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
revoke all on function public.qlcl_technique_key_v1(text) from public, anon, authenticated;
grant execute on function public.qlcl_technique_key_v1(text) to service_role;
