-- Sửa lỗi tạo Audit/Tracer: hàm qlcl_create_domain_record_v1 ghi cột `title`
-- vào public.audits nhưng bảng này không có cột đó (tiêu đề nằm ở public.records).
-- Chỉ bỏ cột `title`/giá trị v_title khỏi câu INSERT audits; phần còn lại giữ nguyên.
do $$
declare
  v_def text;
  v_new text;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'qlcl_create_domain_record_v1';
  if v_def is null then raise exception 'qlcl_create_domain_record_v1 không tồn tại'; end if;
  v_new := replace(v_def, 'audit_type,work_year,title,objective', 'audit_type,work_year,objective');
  v_new := replace(v_new, 'p_work_year,v_title,nullif(trim(v_fields->>''objective'')', 'p_work_year,nullif(trim(v_fields->>''objective'')');
  if v_new = v_def then return; end if; -- đã sửa trước đó
  if position('audit_type,work_year,objective' in v_new) = 0
     or position('p_work_year,v_title,nullif(trim(v_fields->>''objective'')' in v_new) > 0 then
    raise exception 'Không thay được đoạn INSERT audits như dự kiến';
  end if;
  execute v_new;
end $$;
