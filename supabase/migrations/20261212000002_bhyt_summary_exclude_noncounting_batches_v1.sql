-- Thẻ KPI tiền của Rà soát BHYT không cộng ca thuộc lô không tính tiền (tự kiểm tra, BHXH gửi trước).
-- Số ca (open/high_open và cột cnt) giữ nguyên: đó là việc cần xử lý. Chỉ các số TIỀN loại hai loại lô này.
-- Ca không thuộc lô nào (nhập tay, quy tắc cũ) vẫn tính như trước.
create or replace function public.qlcl_bhyt_review_summary_v1(p_organization_id uuid)
returns jsonb language sql stable set search_path to 'public' as $$
  with f as (
    select x.*, not coalesce(b.kind in ('SELF_CHECK','PRE_NOTICE'), false) as counts_money
    from public.bhyt_review_findings x left join public.bhyt_import_batches b on b.id = x.batch_id
    where x.organization_id = p_organization_id
  )
  select jsonb_build_object(
    'open', (select count(*) from f where status = 'OPEN'),
    'high_open', (select count(*) from f where status = 'OPEN' and risk_level = 'HIGH'),
    'amount_open', coalesce((select sum(amount_at_risk) from f where counts_money and status in ('OPEN','EXPLAINED')), 0),
    'amount_rejected', coalesce((select sum(amount_at_risk) from f where counts_money and status = 'REJECTED'), 0),
    'by_issue', coalesce((select jsonb_agg(to_jsonb(t) order by t.cnt desc) from (select issue_type, count(*) as cnt, coalesce(sum(amount_at_risk) filter (where counts_money), 0) as amount from f group by issue_type) t), '[]'::jsonb),
    'by_department', coalesce((select jsonb_agg(to_jsonb(t) order by t.cnt desc) from (select department_id, count(*) as cnt, coalesce(sum(amount_at_risk) filter (where counts_money), 0) as amount from f group by department_id) t), '[]'::jsonb));
$$;
