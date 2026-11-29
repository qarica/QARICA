-- Sửa 2 hàm còn gọi next_record_code(text,int) (chữ ký cũ, không còn tồn tại):
-- chữ ký hiện hành là next_record_code(uuid organization_id, text, int).
-- Hậu quả trước khi sửa: "Phê duyệt & tạo đề án" (đề xuất cải tiến) và
-- "Tạo đếm ngược" của Inspection đều lỗi 400 chung chung.
do $$
declare
  r record; v_def text; v_new text;
begin
  for r in select * from (values
    ('qlcl_approve_proposal_create_project_v1', 'next_record_code(''IMPROVEMENT_PROJECT'',v_source.work_year)', 'next_record_code(v_source.organization_id,''IMPROVEMENT_PROJECT'',v_source.work_year)'),
    ('qlcl_generate_inspection_countdown_v1', 'next_record_code(''ACTION'', v_record.work_year)', 'next_record_code(v_record.organization_id,''ACTION'', v_record.work_year)')
  ) t(fn, old_call, new_call) loop
    select pg_get_functiondef(p.oid) into v_def
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = r.fn;
    if v_def is null then raise exception 'Không có hàm %', r.fn; end if;
    v_new := replace(v_def, r.old_call, r.new_call);
    if v_new = v_def then
      if position(r.new_call in v_def) = 0 then raise exception 'Không thay được lời gọi trong %', r.fn; end if;
    else
      execute v_new;
    end if;
  end loop;
end $$;
