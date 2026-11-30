-- Cho phép sửa nội dung nền của Đề xuất cải tiến (IMPROVEMENT_PROPOSAL) khi còn DRAFT/RETURNED.
-- Trước đây đề xuất tạo thiếu "Dữ liệu nền" bị kẹt: nút Gửi đề xuất khóa mà không sửa được.
-- Chỉ thêm nhánh mới vào qlcl_update_quality_record_content_v1; nhánh FINDING/CAPA/RISK giữ nguyên.
do $$
declare v_def text; v_new text;
  v_branch text := $b$  elsif v_type='IMPROVEMENT_PROPOSAL' then
    select ip.id,ip.workflow_status,to_jsonb(ip) into v_row_id,v_status,v_old
    from public.improvement_proposals ip
    where ip.record_id=p_record_id
    for update;
    if not found then raise exception 'Không tìm thấy dữ liệu đề xuất cải tiến'; end if;
    if v_status not in ('DRAFT','RETURNED') then
      raise exception 'Đề xuất chỉ được sửa nội dung nền khi còn nháp hoặc bị trả bổ sung';
    end if;
    if nullif(trim(coalesce(p_patch->>'problem_description','')),'') is null then
      raise exception 'Vấn đề / thực trạng là bắt buộc';
    end if;
    update public.improvement_proposals
    set title=v_title,
        source_type=nullif(trim(coalesce(p_patch->>'source_type','')),''),
        problem_description=trim(p_patch->>'problem_description'),
        reason_for_improvement=nullif(trim(coalesce(p_patch->>'reason_for_improvement','')),''),
        existing_data_summary=nullif(trim(coalesce(p_patch->>'existing_data_summary','')),''),
        proposed_scope=nullif(trim(coalesce(p_patch->>'proposed_scope','')),''),
        updated_at=v_now
    where id=v_row_id;
    select to_jsonb(ip) into v_new from public.improvement_proposals ip where ip.id=v_row_id;

  else
    select rsk.id$b$;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='qlcl_update_quality_record_content_v1';
  if v_def is null then raise exception 'Không có hàm qlcl_update_quality_record_content_v1'; end if;
  if position('IMPROVEMENT_PROPOSAL' in v_def) > 0 then return; end if;
  v_new := replace(v_def, 'if v_type not in (''FINDING'',''CAPA'',''RISK'') then', 'if v_type not in (''FINDING'',''CAPA'',''RISK'',''IMPROVEMENT_PROPOSAL'') then');
  v_new := regexp_replace(v_new, E'  else\\s+select rsk\\.id', replace(v_branch, '\', '\\'), 1, 1);
  if position('IMPROVEMENT_PROPOSAL' in v_new) = 0 or position('elsif v_type=''IMPROVEMENT_PROPOSAL''' in v_new) = 0 then
    raise exception 'Không chèn được nhánh IMPROVEMENT_PROPOSAL';
  end if;
  execute v_new;
end $$;
