-- Truy trách nhiệm: ghi mã hành nghề của người chỉ định/thực hiện (trích từ file HIS, vd MA_BAC_SI) và nối với hồ sơ hành nghề khi khớp số CCHN.
-- Đây là mã nghề nghiệp của nhân viên, không phải định danh người bệnh.
alter table public.bhyt_review_findings add column if not exists ordering_staff_code text;
alter table public.bhyt_review_findings add column if not exists performing_staff_code text;
alter table public.bhyt_review_findings add column if not exists ordering_practitioner_id uuid references public.practitioner_credentials(id) on delete set null;
alter table public.bhyt_review_findings add column if not exists performing_practitioner_id uuid references public.practitioner_credentials(id) on delete set null;
create index if not exists bhyt_review_ordering_idx on public.bhyt_review_findings(organization_id, ordering_staff_code) where ordering_staff_code is not null;

create or replace function public.qlcl_bhyt_review_by_staff_v1(p_organization_id uuid, p_limit int default 20)
returns jsonb language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.cnt desc, t.amount desc), '[]'::jsonb) from (
    select ordering_staff_code as staff_code, ordering_practitioner_id as practitioner_id, count(*) as cnt,
      count(*) filter (where risk_level = 'HIGH') as high_cnt, coalesce(sum(amount_at_risk), 0) as amount
    from public.bhyt_review_findings
    where organization_id = p_organization_id and ordering_staff_code is not null and status <> 'CLOSED'
    group by ordering_staff_code, ordering_practitioner_id
    order by count(*) desc, coalesce(sum(amount_at_risk), 0) desc
    limit greatest(1, least(p_limit, 100))
  ) t;
$$;
revoke all on function public.qlcl_bhyt_review_by_staff_v1(uuid, int) from public, anon, authenticated;
grant execute on function public.qlcl_bhyt_review_by_staff_v1(uuid, int) to service_role;
