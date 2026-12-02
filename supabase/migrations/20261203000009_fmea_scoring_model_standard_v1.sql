-- Nạp mô hình chấm điểm chuẩn cho FMEA và HFMEA (production chưa có mô hình PUBLISHED nên
-- không tạo/gửi duyệt được FMEA có chấm điểm). Chỉ nạp khi chưa có mô hình PUBLISHED cùng phương pháp.
insert into public.fmea_scoring_model_versions(name, method, version_no, status, effective_from)
select v.name, v.method, 1, 'PUBLISHED', date '2026-01-01'
from (values
  ('FMEA chuẩn — S×O×D (thang 1–10, RPN = S×O×D)', 'FMEA'),
  ('HFMEA chuẩn — Hazard Score (thang 1–4)', 'HFMEA')
) v(name, method)
where not exists (select 1 from public.fmea_scoring_model_versions m where m.method = v.method and m.status = 'PUBLISHED');
