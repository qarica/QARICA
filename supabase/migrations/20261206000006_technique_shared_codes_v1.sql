-- Danh mục mã dịch vụ kỹ thuật dùng chung (QĐ 2010/QĐ-BYT): nối mã dịch vụ (MA_DICH_VU) với mã kỹ thuật Phụ lục 1 TT23
-- và mã tương đương trên cổng giám định BHYT. Dữ liệu dùng chung, không theo tổ chức; chỉ SYSTEM_ADMIN được nhập
-- (permission technique_reference.manage). Không có dữ liệu nhúng sẵn trong code.

create table if not exists public.technique_shared_codes (
  id uuid primary key default gen_random_uuid(),
  ma_dich_vu text not null,
  equiv_code text,
  pl1_code text not null,
  chapter text,
  name_tt23 text,
  name_price text,
  name_tt43 text,
  pttt_class text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists technique_shared_codes_ma_uq on public.technique_shared_codes(lower(ma_dich_vu));
create index if not exists technique_shared_codes_pl1_idx on public.technique_shared_codes(lower(pl1_code));
create index if not exists technique_shared_codes_equiv_idx on public.technique_shared_codes(public.qlcl_technique_key_v1(equiv_code));

alter table public.technique_shared_codes enable row level security;
drop policy if exists qlcl_authenticated_select on public.technique_shared_codes;
create policy qlcl_authenticated_select on public.technique_shared_codes for select to authenticated using (true);

create or replace function public.qlcl_technique_upsert_shared_v1(p_rows jsonb, p_user uuid)
returns table(inserted bigint, updated bigint)
language sql security invoker set search_path = public as $$
  with src as (
    select distinct on (lower(btrim(r->>'ma_dich_vu'))) btrim(r->>'ma_dich_vu') as ma_dich_vu,
      nullif(btrim(r->>'equiv_code'), '') as equiv_code, btrim(r->>'pl1_code') as pl1_code,
      nullif(btrim(r->>'chapter'), '') as chapter, nullif(btrim(r->>'name_tt23'), '') as name_tt23,
      nullif(btrim(r->>'name_price'), '') as name_price, nullif(btrim(r->>'name_tt43'), '') as name_tt43,
      nullif(btrim(r->>'pttt_class'), '') as pttt_class
    from jsonb_array_elements(p_rows) r
    where btrim(coalesce(r->>'ma_dich_vu', '')) <> '' and btrim(coalesce(r->>'pl1_code', '')) <> ''
  ), up as (
    insert into public.technique_shared_codes(ma_dich_vu, equiv_code, pl1_code, chapter, name_tt23, name_price, name_tt43, pttt_class, created_by)
    select ma_dich_vu, equiv_code, pl1_code, chapter, name_tt23, name_price, name_tt43, pttt_class, p_user from src
    on conflict (lower(ma_dich_vu)) do update
      set equiv_code = coalesce(excluded.equiv_code, public.technique_shared_codes.equiv_code), pl1_code = excluded.pl1_code,
          chapter = coalesce(excluded.chapter, public.technique_shared_codes.chapter), name_tt23 = coalesce(excluded.name_tt23, public.technique_shared_codes.name_tt23),
          name_price = coalesce(excluded.name_price, public.technique_shared_codes.name_price), name_tt43 = coalesce(excluded.name_tt43, public.technique_shared_codes.name_tt43),
          pttt_class = coalesce(excluded.pttt_class, public.technique_shared_codes.pttt_class), updated_at = now()
    returning (xmax = 0) as is_insert
  )
  select count(*) filter (where is_insert), count(*) filter (where not is_insert) from up;
$$;
revoke all on function public.qlcl_technique_upsert_shared_v1(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_upsert_shared_v1(jsonb, uuid) to service_role;

-- Đối chiếu ở mức Phụ lục 1 (danh mục đang áp dụng đến hết 31/12/2027, TT25/2026/TT-BYT): so khóa mã CC.NNNN trực tiếp,
-- không đi qua ánh xạ sang Phụ lục 2 (một mã mới có thể gộp nhiều mã cũ nên so qua PL2 sẽ khớp nhầm).
create or replace function public.qlcl_technique_compare_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with res as (select * from public.qlcl_technique_resolved_v1(p_organization_id)),
  rec as (select * from public.technique_source_records where organization_id = p_organization_id),
  his as (select r.* from rec r where r.source = 'HIS'),
  hres as (select * from res where source = 'HIS'),
  byt as (select id, code, public.qlcl_technique_key_v1(code) as k from rec where source = 'BYT_APPROVED'),
  portal as (select id, code, public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)) as k from rec where source = 'BHYT_PORTAL'),
  claimable as (select b.id, b.k from byt b where exists (select 1 from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code)))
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
    'his_fee_below_bhyt', (select count(*) from his where coalesce(price_fee, 0) > 0 and coalesce(price_bhyt, 0) > 0 and price_fee < price_bhyt),
    'shared_total', (select count(*) from public.technique_shared_codes),
    'portal_in_byt', (select count(*) from portal p where exists (select 1 from byt b where b.k = p.k)),
    'byt_on_portal', (select count(*) from byt b where exists (select 1 from portal p where p.k = b.k)),
    'byt_claimable', (select count(*) from claimable),
    'byt_claimable_not_portal', (select count(*) from claimable c where not exists (select 1 from portal p where p.k = c.k))
  );
$$;

-- Danh sách ngoại lệ: kind = portal_not_byt (đã áp cổng BHYT nhưng BYT chưa duyệt) hoặc
-- claimable_not_portal (BYT đã duyệt, có mã dùng chung để thanh toán BHYT nhưng chưa áp cổng).
create or replace function public.qlcl_technique_exceptions_v1(p_organization_id uuid, p_kind text)
returns table(id uuid, code text, name text, detail text)
language sql stable security invoker set search_path = public as $$
  with rec as (select * from public.technique_source_records where organization_id = p_organization_id),
  byt as (select r.*, public.qlcl_technique_key_v1(r.code) as k from rec r where r.source = 'BYT_APPROVED'),
  portal as (select r.*, public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) as k from rec r where r.source = 'BHYT_PORTAL')
  select p.id, p.code, p.name, 'Giá: ' || coalesce(p.price_fee::text, p.price_bhyt::text, '—') from portal p
  where p_kind = 'portal_not_byt' and not exists (select 1 from byt b where b.k = p.k)
  union all
  select b.id, b.code, b.name, 'Mã dùng chung: ' || (select string_agg(s.ma_dich_vu, ', ') from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code)) from byt b
  where p_kind = 'claimable_not_portal'
    and exists (select 1 from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code))
    and not exists (select 1 from portal p where p.k = b.k);
$$;
revoke all on function public.qlcl_technique_compare_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_exceptions_v1(uuid, text) from public, anon, authenticated;
grant execute on function public.qlcl_technique_compare_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_exceptions_v1(uuid, text) to service_role;
