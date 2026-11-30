-- Bổ sung Risk Matrix chuẩn 5x5 (Mức độ nghiêm trọng × Khả năng xảy ra).
-- Production chưa có ma trận PUBLISHED nên toàn bộ vòng đánh giá rủi ro không dùng được.
-- Điểm = Severity × Likelihood. Mức: 1-4 LOW, 5-9 MEDIUM, 10-14 HIGH, 15-25 EXTREME.
-- Chỉ nạp khi chưa có ma trận PUBLISHED nào (idempotent, không ghi đè cấu hình sẵn có).
do $$
declare v_id uuid;
begin
  if exists (select 1 from public.risk_matrix_versions where status = 'PUBLISHED') then return; end if;
  insert into public.risk_matrix_versions(name, version_no, likelihood_scale_max, severity_scale_max, status, effective_from, published_at)
  values ('Ma trận rủi ro chuẩn 5×5', 1, 5, 5, 'PUBLISHED', date '2026-01-01', now())
  returning id into v_id;
  insert into public.risk_matrix_cells(matrix_version_id, likelihood_value, severity_value, score, risk_level)
  select v_id, l, s, l*s,
    case when l*s <= 4 then 'LOW' when l*s <= 9 then 'MEDIUM' when l*s <= 14 then 'HIGH' else 'EXTREME' end
  from generate_series(1,5) l, generate_series(1,5) s;
end $$;
