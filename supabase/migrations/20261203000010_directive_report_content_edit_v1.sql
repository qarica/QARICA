-- Cho phép sửa nội dung nền của Chỉ đạo (DIRECTIVE, khi OPEN) và Nghĩa vụ báo cáo (REPORT, khi NOT_DUE).
-- Trước đây tạo thiếu Người phụ trách / Yêu cầu / Nơi nhận thì nút bước tiếp theo khóa vĩnh viễn.
do $$
declare v_def text; v_new text;
  v_branch text := $b$  elsif v_type='DIRECTIVE' then
    select d.id,d.workflow_status,to_jsonb(d) into v_row_id,v_status,v_old
    from public.external_directives d where d.record_id=p_record_id for update;
    if not found then raise exception 'Không tìm thấy dữ liệu chỉ đạo'; end if;
    if v_status <> 'OPEN' then raise exception 'Chỉ đạo chỉ được sửa nội dung nền khi còn ở trạng thái mới tiếp nhận'; end if;
    update public.external_directives
    set source_authority=nullif(trim(coalesce(p_patch->>'source_authority','')),''),
        directive_type=nullif(trim(coalesce(p_patch->>'directive_type','')),''),
        document_number=nullif(trim(coalesce(p_patch->>'document_number','')),''),
        issued_date=case when nullif(trim(coalesce(p_patch->>'issued_date','')),'') is null then null else (p_patch->>'issued_date')::date end,
        effective_date=case when nullif(trim(coalesce(p_patch->>'effective_date','')),'') is null then null else (p_patch->>'effective_date')::date end,
        received_date=case when nullif(trim(coalesce(p_patch->>'received_date','')),'') is null then null else (p_patch->>'received_date')::date end,
        implementation_due_date=case when nullif(trim(coalesce(p_patch->>'implementation_due_date','')),'') is null then null else (p_patch->>'implementation_due_date')::date end,
        report_due_date=case when nullif(trim(coalesce(p_patch->>'report_due_date','')),'') is null then null else (p_patch->>'report_due_date')::date end,
        priority=coalesce(nullif(upper(trim(coalesce(p_patch->>'priority',''))),''),priority),
        summary=nullif(trim(coalesce(p_patch->>'summary','')),''),
        requirements=nullif(trim(coalesce(p_patch->>'requirements','')),''),
        owner_user_id=case when nullif(trim(coalesce(p_patch->>'owner_user_id','')),'') is null then null else (p_patch->>'owner_user_id')::uuid end,
        updated_at=v_now
    where id=v_row_id;
    update public.records set owner_user_id=case when nullif(trim(coalesce(p_patch->>'owner_user_id','')),'') is null then owner_user_id else (p_patch->>'owner_user_id')::uuid end where id=p_record_id;
    select to_jsonb(d) into v_new from public.external_directives d where d.id=v_row_id;
  elsif v_type='REPORT' then
    select r.id,r.workflow_status,to_jsonb(r) into v_row_id,v_status,v_old
    from public.reporting_obligations r where r.record_id=p_record_id for update;
    if not found then raise exception 'Không tìm thấy dữ liệu nghĩa vụ báo cáo'; end if;
    if v_status <> 'NOT_DUE' then raise exception 'Nghĩa vụ báo cáo chỉ được sửa nội dung nền trước khi bắt đầu chuẩn bị'; end if;
    update public.reporting_obligations
    set report_type=nullif(trim(coalesce(p_patch->>'report_type','')),''),
        reporting_period=nullif(trim(coalesce(p_patch->>'reporting_period','')),''),
        reporting_period_start=case when nullif(trim(coalesce(p_patch->>'reporting_period_start','')),'') is null then null else (p_patch->>'reporting_period_start')::date end,
        reporting_period_end=case when nullif(trim(coalesce(p_patch->>'reporting_period_end','')),'') is null then null else (p_patch->>'reporting_period_end')::date end,
        data_cutoff_date=case when nullif(trim(coalesce(p_patch->>'data_cutoff_date','')),'') is null then null else (p_patch->>'data_cutoff_date')::date end,
        due_date=case when nullif(trim(coalesce(p_patch->>'due_date','')),'') is null then null else (p_patch->>'due_date')::date end,
        recipient_name=nullif(trim(coalesce(p_patch->>'recipient_name','')),''),
        submission_method=nullif(trim(coalesce(p_patch->>'submission_method','')),''),
        notes=nullif(trim(coalesce(p_patch->>'notes','')),''),
        preparer_user_id=case when nullif(trim(coalesce(p_patch->>'preparer_user_id','')),'') is null then null else (p_patch->>'preparer_user_id')::uuid end,
        updated_at=v_now
    where id=v_row_id;
    update public.records set owner_user_id=case when nullif(trim(coalesce(p_patch->>'preparer_user_id','')),'') is null then owner_user_id else (p_patch->>'preparer_user_id')::uuid end where id=p_record_id;
    select to_jsonb(r) into v_new from public.reporting_obligations r where r.id=v_row_id;
  elsif v_type='IMPROVEMENT_PROPOSAL' then$b$;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='qlcl_update_quality_record_content_v1';
  if v_def is null then raise exception 'Không có hàm qlcl_update_quality_record_content_v1'; end if;
  if position('elsif v_type=''DIRECTIVE''' in v_def) > 0 then return; end if;
  v_new := replace(v_def, '''RISK'',''IMPROVEMENT_PROPOSAL'') then', '''RISK'',''IMPROVEMENT_PROPOSAL'',''DIRECTIVE'',''REPORT'') then');
  v_new := replace(v_new, '  elsif v_type=''IMPROVEMENT_PROPOSAL'' then', v_branch);
  if position('elsif v_type=''DIRECTIVE''' in v_new) = 0 or position('''DIRECTIVE'',''REPORT'') then' in v_new) = 0 then
    raise exception 'Không chèn được nhánh DIRECTIVE/REPORT';
  end if;
  execute v_new;
end $$;
