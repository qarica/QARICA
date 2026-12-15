-- 20261215000002_criteria_bonus_functions_v1
-- Đi kèm 20261215000001 (cột criteria_items.is_bonus):
-- 1) qlcl_create_criteria_revision_v1: sao chép is_bonus khi tạo bản Nháp mới (trước đây cột mới sẽ bị mất khi tạo bản cập nhật).
-- 2) qlcl_publish_criteria_version_v1: tổng điểm kỳ vọng khi phát hành chỉ cộng tiêu chí không phải điểm thưởng
--    (48TC: 100 điểm chuẩn, C1 +5 điểm thưởng không vào tổng).
-- Phần còn lại của hai hàm giữ nguyên như bản đang chạy.

CREATE OR REPLACE FUNCTION public.qlcl_create_criteria_revision_v1(p_actor_user_id uuid, p_criteria_set_id uuid, p_effective_from date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_actor public.profiles%rowtype;
  v_set public.criteria_sets%rowtype;
  v_existing public.criteria_set_versions%rowtype;
  v_source public.criteria_set_versions%rowtype;
  v_new_version_id uuid;
  v_new_version_no integer;
  v_item record;
  v_new_item_id uuid;
  v_id_map jsonb := '{}'::jsonb;
  v_cloned integer := 0;
  v_now timestamptz := now();
begin
  select * into v_actor
  from public.profiles
  where user_id=p_actor_user_id and is_active=true;

  if not found or v_actor.organization_id is null then
    raise exception 'Tài khoản không hợp lệ hoặc chưa gắn tổ chức.';
  end if;

  select * into v_set
  from public.criteria_sets
  where id=p_criteria_set_id
    and organization_id=v_actor.organization_id
  for update;

  if not found then raise exception 'Không tìm thấy bộ tiêu chí trong tổ chức hiện tại.'; end if;
  if not v_set.is_active then raise exception 'Bộ tiêu chí đã ngưng áp dụng.'; end if;

  select * into v_existing
  from public.criteria_set_versions
  where criteria_set_id=v_set.id and status='DRAFT'
  order by version_no desc
  limit 1
  for update;

  if found then
    return jsonb_build_object(
      'ok',true,'existing',true,'version_id',v_existing.id,
      'version_no',v_existing.version_no,'cloned_items',0
    );
  end if;

  select * into v_source
  from public.criteria_set_versions
  where criteria_set_id=v_set.id
  order by version_no desc
  limit 1
  for update;

  if not found then raise exception 'Bộ tiêu chí chưa có phiên bản nguồn.'; end if;

  select coalesce(max(version_no),0)+1 into v_new_version_no
  from public.criteria_set_versions
  where criteria_set_id=v_set.id;

  insert into public.criteria_set_versions(
    criteria_set_id,version_no,status,effective_from,created_at,updated_at
  ) values (
    v_set.id,v_new_version_no,'DRAFT',p_effective_from,v_now,v_now
  )
  returning id into v_new_version_id;

  for v_item in
    select * from public.criteria_items
    where criteria_version_id=v_source.id
      and parent_criteria_item_id is null
    order by sequence_no,id
  loop
    insert into public.criteria_items(
      criteria_version_id,code,title,description,sequence_no,
      chapter_code,chapter_name,score_weight,is_core,is_mandatory,max_score,
      parent_criteria_item_id,item_type,owner_department_id,support_department_ids,is_active,is_bonus,created_at,updated_at
    ) values (
      v_new_version_id,v_item.code,v_item.title,v_item.description,v_item.sequence_no,
      v_item.chapter_code,v_item.chapter_name,v_item.score_weight,v_item.is_core,
      v_item.is_mandatory,v_item.max_score,null,
      coalesce(v_item.item_type,'CRITERION'),v_item.owner_department_id,
      coalesce(v_item.support_department_ids,'{}'::uuid[]),v_item.is_active,coalesce(v_item.is_bonus,false),v_now,v_now
    )
    returning id into v_new_item_id;
    v_id_map:=v_id_map||jsonb_build_object(v_item.id::text,v_new_item_id::text);
    v_cloned:=v_cloned+1;
  end loop;

  for v_item in
    select * from public.criteria_items
    where criteria_version_id=v_source.id
      and parent_criteria_item_id is not null
    order by sequence_no,id
  loop
    if not (v_id_map ? v_item.parent_criteria_item_id::text) then
      raise exception 'Không sao chép được cấu trúc cha/con của tiêu chí.';
    end if;

    insert into public.criteria_items(
      criteria_version_id,code,title,description,sequence_no,
      chapter_code,chapter_name,score_weight,is_core,is_mandatory,max_score,
      parent_criteria_item_id,item_type,owner_department_id,support_department_ids,is_active,is_bonus,created_at,updated_at
    ) values (
      v_new_version_id,v_item.code,v_item.title,v_item.description,v_item.sequence_no,
      v_item.chapter_code,v_item.chapter_name,v_item.score_weight,v_item.is_core,
      v_item.is_mandatory,v_item.max_score,
      (v_id_map->>v_item.parent_criteria_item_id::text)::uuid,
      coalesce(v_item.item_type,'SUBITEM'),v_item.owner_department_id,
      coalesce(v_item.support_department_ids,'{}'::uuid[]),v_item.is_active,coalesce(v_item.is_bonus,false),v_now,v_now
    )
    returning id into v_new_item_id;
    v_id_map:=v_id_map||jsonb_build_object(v_item.id::text,v_new_item_id::text);
    v_cloned:=v_cloned+1;
  end loop;

  insert into public.audit_logs(
    actor_user_id,table_name,row_id,action_type,new_value,reason,request_meta
  ) values (
    p_actor_user_id,'criteria_set_versions',v_new_version_id,'CRITERIA_VERSION_CREATE',
    jsonb_build_object(
      'criteria_set_id',v_set.id,'source_version_id',v_source.id,
      'version_no',v_new_version_no,'status','DRAFT',
      'effective_from',p_effective_from,'cloned_items',v_cloned
    ),
    'Tạo bản cập nhật Nháp từ phiên bản gần nhất.',
    jsonb_build_object('source','qlcl-ui','transaction','qlcl_create_criteria_revision_v1')
  );

  return jsonb_build_object(
    'ok',true,'existing',false,'version_id',v_new_version_id,
    'version_no',v_new_version_no,'cloned_items',v_cloned
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.qlcl_publish_criteria_version_v1(p_criteria_set_id uuid, p_version_id uuid, p_actor_user_id uuid, p_expected_total_score numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_actor public.profiles%rowtype;
  v_set public.criteria_sets%rowtype;
  v_version public.criteria_set_versions%rowtype;
  v_active_items integer := 0;
  v_computed_total_score numeric;
  v_effective_from date;
  v_previous_to date;
  v_now timestamptz := now();
  v_retired_count integer := 0;
begin
  if p_criteria_set_id is null or p_version_id is null or p_actor_user_id is null then
    raise exception 'Thiếu bộ tiêu chí, phiên bản hoặc người phát hành.';
  end if;

  select * into v_actor
  from public.profiles
  where user_id=p_actor_user_id and is_active=true;
  if not found or v_actor.organization_id is null then
    raise exception 'Tài khoản không hợp lệ hoặc chưa gắn tổ chức.';
  end if;

  select * into v_set
  from public.criteria_sets
  where id=p_criteria_set_id
    and organization_id=v_actor.organization_id
  for update;
  if not found then
    raise exception 'Không tìm thấy bộ tiêu chí trong tổ chức hiện tại.';
  end if;
  if not v_set.is_active then
    raise exception 'Bộ tiêu chí đã ngưng áp dụng.';
  end if;

  select * into v_version
  from public.criteria_set_versions
  where id=p_version_id
    and criteria_set_id=p_criteria_set_id
  for update;
  if not found then
    raise exception 'Không tìm thấy phiên bản cần phát hành.';
  end if;
  if v_version.status <> 'DRAFT' then
    raise exception 'Chỉ phiên bản Nháp mới được phát hành.';
  end if;

  select count(*) into v_active_items
  from public.criteria_items
  where criteria_version_id=p_version_id
    and is_active=true;
  if v_active_items < 1 then
    raise exception 'Phiên bản chưa có tiêu chí hoạt động.';
  end if;

  if p_expected_total_score is not null then
    -- Tiêu chí điểm thưởng (is_bonus) không tính vào tổng điểm chuẩn.
    select coalesce(sum(max_score),0) into v_computed_total_score
    from public.criteria_items
    where criteria_version_id=p_version_id
      and is_active=true
      and is_bonus=false;
    if v_computed_total_score is distinct from p_expected_total_score then
      raise exception 'Tổng điểm tối đa hiện tại (%) không khớp tổng điểm kỳ vọng (%). Kiểm tra lại danh sách tiêu chí trước khi phát hành.', v_computed_total_score, p_expected_total_score;
    end if;
  end if;

  v_effective_from := coalesce(v_version.effective_from,(v_now at time zone 'Asia/Ho_Chi_Minh')::date);
  v_previous_to := v_effective_from - 1;

  update public.criteria_set_versions
  set status='RETIRED',
      effective_to=v_previous_to,
      updated_at=v_now
  where criteria_set_id=p_criteria_set_id
    and status='PUBLISHED'
    and id<>p_version_id;
  get diagnostics v_retired_count = row_count;

  update public.criteria_set_versions
  set status='PUBLISHED',
      effective_from=v_effective_from,
      effective_to=null,
      published_at=v_now,
      updated_at=v_now
  where id=p_version_id
    and criteria_set_id=p_criteria_set_id
    and status='DRAFT';
  if not found then
    raise exception 'Trạng thái phiên bản đã thay đổi. Vui lòng tải lại.';
  end if;

  insert into public.audit_logs(
    actor_user_id,table_name,row_id,action_type,
    old_value,new_value,reason,request_meta
  ) values (
    p_actor_user_id,
    'criteria_set_versions',
    p_version_id,
    'CRITERIA_SET_PUBLISH',
    jsonb_build_object(
      'status',v_version.status,
      'effective_from',v_version.effective_from,
      'effective_to',v_version.effective_to
    ),
    jsonb_build_object(
      'status','PUBLISHED',
      'version_no',v_version.version_no,
      'effective_from',v_effective_from,
      'active_item_count',v_active_items,
      'retired_previous_versions',v_retired_count
    ),
    'Phát hành phiên bản bộ tiêu chí.',
    jsonb_build_object(
      'source','qlcl-ui',
      'organization_id',v_actor.organization_id,
      'criteria_set_id',p_criteria_set_id,
      'transaction','qlcl_publish_criteria_version_v1'
    )
  );

  return jsonb_build_object(
    'ok',true,
    'status','PUBLISHED',
    'version_id',p_version_id,
    'version_no',v_version.version_no,
    'effective_from',v_effective_from,
    'active_item_count',v_active_items,
    'retired_previous_versions',v_retired_count
  );
end;
$function$;

-- Rollback (chạy tay nếu cần quay lại):
--   tạo lại hai hàm theo bản trước: bỏ is_bonus khỏi hai câu insert của qlcl_create_criteria_revision_v1
--   và bỏ điều kiện "and is_bonus=false" trong qlcl_publish_criteria_version_v1.
