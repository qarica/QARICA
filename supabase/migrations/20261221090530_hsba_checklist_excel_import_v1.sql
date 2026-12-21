-- Import a single checklist in one transaction; no published data changes.
create or replace function public.qlcl_import_hsba_checklist_v1(
  p_actor_user_id uuid, p_audit_type text, p_template_id uuid, p_name text, p_criteria jsonb
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_org uuid;
  v_template_id uuid;
  v_version_id uuid;
  v_template public.hsba_checklist_templates%rowtype;
  v_row jsonb;
  v_group_id uuid;
  v_new jsonb;
  v_order int := 0;
  v_group_count int;
begin
  select organization_id into v_org from public.profiles
    where user_id = p_actor_user_id and is_active = true;
  if v_org is null or p_audit_type is null or p_audit_type not in ('HSBA','PHAC_DO_DIEU_TRI','QTKT_NOI_TRU') then
    raise exception 'Tài khoản hoặc loại bảng kiểm không hợp lệ';
  end if;
  if p_criteria is null or jsonb_typeof(p_criteria) <> 'array' then
    raise exception 'Danh sách tiêu chí không hợp lệ';
  end if;
  if jsonb_array_length(p_criteria) not between 1 and 500 then
    raise exception 'Cần từ 1 đến 500 tiêu chí';
  end if;
  if exists (select 1 from jsonb_array_elements(p_criteria) r
      where jsonb_typeof(r->'group') is distinct from 'string'
         or jsonb_typeof(r->'content') is distinct from 'string'
         or char_length(btrim(r->>'group')) not between 1 and 200
         or char_length(btrim(r->>'content')) not between 1 and 500
         or coalesce(char_length(r->>'category'),0) > 200)
    then raise exception 'Tiêu chí không hợp lệ'; end if;
  if (select count(*) from jsonb_array_elements(p_criteria)) <>
     (select count(distinct (lower(btrim(r->>'group')),lower(btrim(r->>'content')),lower(coalesce(btrim(r->>'category'),'')))) from jsonb_array_elements(p_criteria) r)
    then raise exception 'Tiêu chí bị trùng'; end if;

  if p_template_id is null then
    if coalesce(char_length(btrim(p_name)),0) not between 1 and 200 then raise exception 'Tên mẫu không hợp lệ'; end if;
    perform pg_advisory_xact_lock(hashtextextended(v_org::text || ':' || p_audit_type || ':' || lower(btrim(p_name)), 0));
    if exists (select 1 from public.hsba_checklist_templates where organization_id=v_org and audit_type=p_audit_type and lower(btrim(name))=lower(btrim(p_name))) then
      raise exception 'Tên mẫu đã tồn tại. Chọn bản nháp trống hoặc đặt tên khác';
    end if;
    v_new := public.qlcl_create_hsba_checklist_template_v1(p_actor_user_id,p_audit_type,p_name,null);
    v_template_id := (v_new->>'id')::uuid;
    v_version_id := (v_new->>'version_id')::uuid;
  else
    select * into v_template from public.hsba_checklist_templates where id=p_template_id
      and organization_id=v_org and audit_type=p_audit_type and is_active for update;
    if not found then raise exception 'Không tìm thấy mẫu bảng kiểm trong tổ chức'; end if;
    if exists (select 1 from public.hsba_checklist_versions where checklist_template_id=p_template_id and status <> 'DRAFT') then
      raise exception 'Không import vào mẫu đã có phiên bản phát hành';
    end if;
    select id into v_version_id from public.hsba_checklist_versions where checklist_template_id=p_template_id and status='DRAFT'
      order by version_no desc limit 1 for update;
    if v_version_id is null then raise exception 'Không có bản nháp'; end if;
    v_template_id := p_template_id;
    if exists (select 1 from public.hsba_checklist_items where checklist_version_id=v_version_id) then
      raise exception 'Bản nháp đã có tiêu chí; không ghi đè';
    end if;
  end if;

  -- Keep existing groups and match exact group labels (including accents); add missing groups.
  for v_row in select value from jsonb_array_elements(p_criteria) loop
    select count(*) into v_group_count from public.hsba_checklist_groups
      where checklist_version_id=v_version_id and organization_id=v_org and name=btrim(v_row->>'group');
    if v_group_count > 1 then raise exception 'Tên nhóm trùng trong bản nháp'; end if;
    select id into v_group_id from public.hsba_checklist_groups
      where checklist_version_id=v_version_id and organization_id=v_org and name=btrim(v_row->>'group') and is_active;
    if v_group_id is null then
      if v_group_count > 0 then raise exception 'Nhóm tiêu chí đã ngừng dùng'; end if;
      insert into public.hsba_checklist_groups(organization_id,checklist_version_id,name,sort_order)
      values (v_org,v_version_id,btrim(v_row->>'group'),(select coalesce(max(sort_order)+1,0) from public.hsba_checklist_groups where checklist_version_id=v_version_id))
      returning id into v_group_id;
    end if;
    insert into public.hsba_checklist_items(organization_id,audit_type,checklist_version_id,group_id,content,category,sort_order,create_finding_on_partial)
      values(v_org,p_audit_type,v_version_id,v_group_id,btrim(v_row->>'content'),nullif(btrim(v_row->>'category'),''),v_order,false);
    v_order := v_order + 1;
  end loop;
  insert into public.audit_logs(actor_user_id,table_name,row_id,action_type,new_value,reason,request_meta)
    values(p_actor_user_id,'hsba_checklist_templates',v_template_id,'HSBA_CHECKLIST_TEMPLATE_IMPORT',
    jsonb_build_object('version_id',v_version_id,'item_count',v_order),'Import bảng kiểm Excel vào phiên bản Nháp',jsonb_build_object('source','qlcl-ui','transaction','qlcl_import_hsba_checklist_v1'));
  return jsonb_build_object('ok',true,'id',v_template_id,'version_id',v_version_id,'item_count',v_order);
end;
$$;
revoke all on function public.qlcl_import_hsba_checklist_v1(uuid,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.qlcl_import_hsba_checklist_v1(uuid,text,uuid,text,jsonb) to service_role;
