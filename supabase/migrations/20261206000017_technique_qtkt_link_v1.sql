-- Liên kết QTKT/phác đồ/hướng dẫn lâm sàng (document_publications) với kỹ thuật trong danh mục (technique_catalog_items).
-- Một văn bản có thể áp cho nhiều kỹ thuật và ngược lại. "Có QTKT hiệu lực" = có ít nhất một văn bản liên kết đang ở bước PUBLISHED.
-- Nguồn sự thật vẫn là Kiểm soát tài liệu (không tạo bảng văn bản song song); bảng này chỉ là quan hệ.
create table if not exists public.document_publication_techniques (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  document_publication_id uuid not null references public.document_publications(id) on delete cascade,
  technique_id uuid not null references public.technique_catalog_items(id) on delete cascade,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (document_publication_id, technique_id)
);
create index if not exists document_publication_techniques_tech_idx on public.document_publication_techniques(technique_id);
alter table public.document_publication_techniques enable row level security;
drop policy if exists qlcl_authenticated_select on public.document_publication_techniques;
create policy qlcl_authenticated_select on public.document_publication_techniques for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

-- Tổng hợp độ phủ: kỹ thuật đã được duyệt cho ít nhất một khoa và số trong đó đã có văn bản hiệu lực.
create or replace function public.qlcl_technique_qtkt_summary_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with approved as (
    select distinct a.technique_id from public.technique_department_approvals a
    join public.technique_catalog_items i on i.id = a.technique_id and i.is_active
    where a.organization_id = p_organization_id and a.status = 'APPROVED'
  ), covered as (
    select ap.technique_id from approved ap where exists (
      select 1 from public.document_publication_techniques l
      join public.document_publications d on d.id = l.document_publication_id and d.stage = 'PUBLISHED'
      where l.technique_id = ap.technique_id and l.organization_id = p_organization_id)
  )
  select jsonb_build_object('approved', (select count(*) from approved), 'covered', (select count(*) from covered));
$$;

-- Danh sách kỹ thuật đã duyệt cho khoa nhưng chưa có văn bản hiệu lực (phân trang), kèm khoa đang được duyệt.
create or replace function public.qlcl_technique_qtkt_gaps_v1(p_organization_id uuid, p_limit int, p_offset int)
returns jsonb language sql stable security invoker set search_path = public as $$
  with gaps as (
    select i.id as technique_id, i.code, i.name, i.group_name,
      array_agg(distinct dep.name order by dep.name) as departments
    from public.technique_department_approvals a
    join public.technique_catalog_items i on i.id = a.technique_id and i.is_active
    join public.departments dep on dep.id = a.department_id
    where a.organization_id = p_organization_id and a.status = 'APPROVED'
      and not exists (
        select 1 from public.document_publication_techniques l
        join public.document_publications d on d.id = l.document_publication_id and d.stage = 'PUBLISHED'
        where l.technique_id = i.id and l.organization_id = p_organization_id)
    group by i.id, i.code, i.name, i.group_name
  )
  select jsonb_build_object(
    'total', (select count(*) from gaps),
    'rows', coalesce((select jsonb_agg(to_jsonb(g)) from (select * from gaps order by code limit greatest(p_limit,1) offset greatest(p_offset,0)) g), '[]'::jsonb));
$$;
revoke all on function public.qlcl_technique_qtkt_summary_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_qtkt_gaps_v1(uuid, int, int) from public, anon, authenticated;
grant execute on function public.qlcl_technique_qtkt_summary_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_qtkt_gaps_v1(uuid, int, int) to service_role;
