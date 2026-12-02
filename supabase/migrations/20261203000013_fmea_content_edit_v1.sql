-- Cho phép sửa nội dung nền của FMEA (khi còn DRAFT): quy trình, phạm vi, ngày, mô hình chấm điểm, người phụ trách.
do $$
declare v_def text; v_new text;
  v_branch text := $b$  elsif v_type='FMEA' then
    select f.id,f.workflow_status,to_jsonb(f) into v_row_id,v_status,v_old
    from public.fmea_studies f where f.record_id=p_record_id for update;
    if not found then raise exception 'Không tìm thấy dữ liệu FMEA'; end if;
    if v_status <> 'DRAFT' then raise exception 'FMEA chỉ được sửa nội dung nền khi còn nháp'; end if;
    update public.fmea_studies
    set title=v_title,
        process_name=nullif(trim(coalesce(p_patch->>'process_name','')),''),
        scope=nullif(trim(coalesce(p_patch->>'scope','')),''),
        start_date=case when nullif(trim(coalesce(p_patch->>'start_date','')),'') is null then null else (p_patch->>'start_date')::date end,
        target_completion_date=case when nullif(trim(coalesce(p_patch->>'target_completion_date','')),'') is null then null else (p_patch->>'target_completion_date')::date end,
        scoring_model_version_id=case when nullif(trim(coalesce(p_patch->>'scoring_model_version_id','')),'') is null then scoring_model_version_id else (p_patch->>'scoring_model_version_id')::uuid end,
        lead_user_id=case when nullif(trim(coalesce(p_patch->>'lead_user_id','')),'') is null then lead_user_id else (p_patch->>'lead_user_id')::uuid end,
        updated_at=v_now
    where id=v_row_id;
    select to_jsonb(f) into v_new from public.fmea_studies f where f.id=v_row_id;
  elsif v_type='DIRECTIVE' then$b$;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='qlcl_update_quality_record_content_v1';
  if v_def is null then raise exception 'Không có hàm qlcl_update_quality_record_content_v1'; end if;
  if position('elsif v_type=''FMEA''' in v_def) > 0 then return; end if;
  v_new := replace(v_def, '''DIRECTIVE'',''REPORT'') then', '''DIRECTIVE'',''REPORT'',''FMEA'') then');
  v_new := replace(v_new, '  elsif v_type=''DIRECTIVE'' then', v_branch);
  if position('elsif v_type=''FMEA''' in v_new) = 0 or position('''REPORT'',''FMEA'') then' in v_new) = 0 then
    raise exception 'Không chèn được nhánh FMEA';
  end if;
  execute v_new;
end $$;
