-- One transactional write for personnel and registration tracking; existing IDs and history retained.
create or replace function public.save_practice_bundles(p_org uuid,p_actor uuid,p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  b jsonb; c public.practitioner_credentials%rowtype; old_c public.practitioner_credentials%rowtype;
  r public.physician_license_registrations%rowtype; old_r public.physician_license_registrations%rowtype;
  cid uuid; rid uuid; result jsonb := '[]'::jsonb; is_new boolean;
begin
  if p_org is null or p_actor is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and 500 then
    raise exception 'Invalid practice bundle';
  end if;
  if not exists(select 1 from public.profiles where user_id=p_actor and organization_id=p_org) then raise exception 'Invalid actor'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_org::text, 0));
  for b in select value from jsonb_array_elements(p_rows) loop
    cid := nullif(b->>'credential_id','')::uuid;
    rid := nullif(b->>'registration_id','')::uuid;
    is_new := cid is null;
    if not is_new then
      select * into old_c from public.practitioner_credentials where id=cid and organization_id=p_org for update;
      if not found then raise exception 'Personnel not found'; end if;
      c:=old_c;
    else
      c:=null;
      if jsonb_typeof(b->'credential') is distinct from 'object' then raise exception 'Personnel required'; end if;
    end if;
    if jsonb_typeof(b->'credential')='object' then
      c:=jsonb_populate_record(c,b->'credential');
      if c.full_name is null or btrim(c.full_name)='' then raise exception 'Name required'; end if;
      if c.department_id is not null and not exists(select 1 from public.departments where id=c.department_id and organization_id=p_org and is_active) then raise exception 'Invalid department'; end if;
      if c.decision_status='DA_KY' and (is_new or old_c.decision_status<>'DA_KY') then raise exception 'Signed decision requires verification'; end if;
      if is_new then
        if exists(select 1 from public.practitioner_credentials x where organization_id=p_org and
          ((nullif(btrim(c.license_number),'') is not null and lower(btrim(x.license_number))=lower(btrim(c.license_number))) or
           (nullif(btrim(c.national_id),'') is not null and lower(btrim(x.national_id))=lower(btrim(c.national_id))) or
           (lower(btrim(x.full_name))=lower(btrim(c.full_name)) and (x.date_of_birth is null or c.date_of_birth is null or x.date_of_birth=c.date_of_birth)))) then
          raise exception 'Duplicate personnel; refresh and retry';
        end if;
        insert into public.practitioner_credentials(organization_id,created_by,updated_by,department_id,full_name,date_of_birth,gender,national_id,phone,email,license_type,license_number,license_issued_at,license_issued_by,professional_title,display_title,scope_of_practice,proposed_technique,registration_date,decision_no,decision_signed_at,decision_signed_by,decision_status,practice_status_note,license_expiry_date,notes)
          values(p_org,p_actor,p_actor,c.department_id,c.full_name,c.date_of_birth,c.gender,c.national_id,c.phone,c.email,c.license_type,c.license_number,c.license_issued_at,c.license_issued_by,c.professional_title,c.display_title,c.scope_of_practice,c.proposed_technique,c.registration_date,c.decision_no,c.decision_signed_at,c.decision_signed_by,coalesce(c.decision_status,'CHUA_SOAN'),c.practice_status_note,c.license_expiry_date,c.notes) returning * into c;
        cid:=c.id;
      else
        update public.practitioner_credentials set department_id=c.department_id,full_name=c.full_name,date_of_birth=c.date_of_birth,gender=c.gender,national_id=c.national_id,phone=c.phone,email=c.email,license_type=c.license_type,license_number=c.license_number,license_issued_at=c.license_issued_at,license_issued_by=c.license_issued_by,professional_title=c.professional_title,display_title=c.display_title,scope_of_practice=c.scope_of_practice,proposed_technique=c.proposed_technique,registration_date=c.registration_date,decision_no=c.decision_no,decision_signed_at=c.decision_signed_at,decision_signed_by=c.decision_signed_by,decision_status=c.decision_status,practice_status_note=c.practice_status_note,license_expiry_date=c.license_expiry_date,notes=c.notes,
          updated_by=p_actor,updated_at=now(),
          decision_verified_at=case when c.decision_status<>'DA_KY' then null else old_c.decision_verified_at end,
          decision_verified_by=case when c.decision_status<>'DA_KY' then null else old_c.decision_verified_by end
          where id=cid and organization_id=p_org returning * into c;
      end if;
      insert into public.audit_logs(actor_user_id,table_name,row_id,action_type,new_value,reason,request_meta)
        values(p_actor,'practitioner_credentials',cid,case when is_new then 'PRACTITIONER_CREDENTIAL_CREATE' else 'PRACTITIONER_CREDENTIAL_UPDATE' end,jsonb_build_object('id',cid),'Lưu hồ sơ hành nghề hợp nhất.',jsonb_build_object('source','practice-bundle'));
    end if;
    if jsonb_typeof(b->'registration')='object' then
      r:=jsonb_populate_record(null::public.physician_license_registrations,b->'registration');
      if r.department_id is null or not exists(select 1 from public.departments where id=r.department_id and organization_id=p_org and is_active) then raise exception 'Invalid registration department'; end if;
      if r.role_type not in ('BS','GDTT_TK') or r.case_type not in ('NEW_HIRE','INTERNAL_TRANSFER') or r.effective_date is null or r.status not in ('PENDING','REGISTERED') then raise exception 'Invalid registration'; end if;
      r.deadline:=r.effective_date + case when r.case_type='INTERNAL_TRANSFER' then -10 when r.role_type='GDTT_TK' then 14 else 60 end;
      if exists(select 1 from public.physician_license_registrations x where organization_id=p_org and x.id is distinct from rid and x.department_id=r.department_id and x.effective_date=r.effective_date and (x.credential_id=cid or lower(btrim(x.physician_name))=lower(btrim(c.full_name)) or (nullif(r.physician_code,'') is not null and x.physician_code=r.physician_code))) then raise exception 'Duplicate registration; refresh and retry'; end if;
      if rid is null then
        insert into public.physician_license_registrations(organization_id,credential_id,department_id,physician_name,physician_code,role_type,case_type,effective_date,deadline,status,registered_at,notes,created_by)
          values(p_org,cid,r.department_id,c.full_name,r.physician_code,r.role_type,r.case_type,r.effective_date,r.deadline,r.status,case when r.status='REGISTERED' then r.registered_at else null end,r.notes,p_actor) returning id into rid;
      else
        select * into old_r from public.physician_license_registrations where id=rid and organization_id=p_org and credential_id=cid and status='PENDING' for update;
        if not found then raise exception 'Registration is no longer editable'; end if;
        update public.physician_license_registrations set department_id=r.department_id,physician_name=c.full_name,physician_code=r.physician_code,role_type=r.role_type,case_type=r.case_type,effective_date=r.effective_date,deadline=r.deadline,status=r.status,registered_at=case when r.status='REGISTERED' then r.registered_at else null end,notes=r.notes,updated_at=now()
          where id=rid and organization_id=p_org and status='PENDING';
      end if;
      if r.status='REGISTERED' and r.registered_at is not null then
        update public.practitioner_credentials set registration_date=(r.registered_at at time zone 'Asia/Ho_Chi_Minh')::date,updated_by=p_actor,updated_at=now() where id=cid and organization_id=p_org;
      end if;
      insert into public.audit_logs(actor_user_id,table_name,row_id,action_type,new_value,reason,request_meta)
        values(p_actor,'physician_license_registrations',rid,'PRACTICE_REGISTRATION_SAVE',jsonb_build_object('credential_id',cid,'status',r.status),'Lưu đăng ký hành nghề hợp nhất.',jsonb_build_object('source','practice-bundle'));
    end if;
    result:=result||jsonb_build_array(jsonb_build_object('credential_id',cid,'registration_id',rid));
  end loop;
  return result;
end; $$;
revoke all on function public.save_practice_bundles(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.save_practice_bundles(uuid,uuid,jsonb) to service_role;
