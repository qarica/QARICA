-- Sổ rà soát rủi ro BHYT: ghi nhận ca nghi sai lệch có nguy cơ bị xuất toán (chẩn đoán – phác đồ – chỉ định thuốc/VTTH/CLS),
-- theo dõi xử lý (giải trình, điều chỉnh, bị xuất toán). Phần mềm KHÔNG kết nối HIS: dữ liệu do người rà soát nhập.
-- KHÔNG lưu định danh người bệnh: chỉ mã ca/mã HSBA nội bộ trong case_ref. Generic theo tổ chức/năm (loại sai lệch là cấu trúc chung).
create table if not exists public.bhyt_review_findings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  review_date date not null,
  department_id uuid references public.departments(id),
  case_ref text not null check (char_length(btrim(case_ref)) between 1 and 100),
  issue_type text not null check (issue_type in ('CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN','THUOC_NGOAI_PHAC_DO','VTTH_KHONG_HOP_LE','CAN_LAM_SANG_LAP','KY_THUAT_NGOAI_DANH_MUC','THIEU_HO_SO','SAI_MA_DICH_VU','KHAC')),
  risk_level text not null default 'MEDIUM' check (risk_level in ('LOW','MEDIUM','HIGH')),
  amount_at_risk numeric(14,0) check (amount_at_risk is null or amount_at_risk >= 0),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  technique_id uuid references public.technique_catalog_items(id) on delete set null,
  status text not null default 'OPEN' check (status in ('OPEN','EXPLAINED','CORRECTED','REJECTED','CLOSED')),
  resolution_note text,
  -- Nguồn: nhập tay hoặc sinh ra từ file xuất HIS qua bộ quy tắc (rule_code). Không lưu dòng dữ liệu gốc, chỉ lưu kết quả nghi sai lệch.
  source text not null default 'MANUAL' check (source in ('MANUAL','IMPORT')),
  rule_code text,
  item_code text,
  item_name text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bhyt_review_org_date_idx on public.bhyt_review_findings(organization_id, review_date desc);
create index if not exists bhyt_review_org_status_idx on public.bhyt_review_findings(organization_id, status, risk_level);
-- Nhập lại cùng file không tạo trùng: một ca + quy tắc + mã mục chỉ có một dòng (giữ nguyên trạng thái xử lý đã có).
create unique index if not exists bhyt_review_import_uidx on public.bhyt_review_findings(organization_id, lower(case_ref), rule_code, coalesce(lower(item_code), '')) where source = 'IMPORT';

-- Quy tắc tương thích chẩn đoán - chỉ định do bệnh viện khai báo: mã mục (thuốc/VTTH/dịch vụ) chỉ hợp lệ khi mã ICD chính khớp một trong các tiền tố cho phép.
create table if not exists public.bhyt_review_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  item_code text not null check (char_length(btrim(item_code)) between 1 and 80),
  icd_prefix text not null check (char_length(btrim(icd_prefix)) between 1 and 20),
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (organization_id, item_code, icd_prefix)
);
alter table public.bhyt_review_rules enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_review_rules;
create policy qlcl_authenticated_select on public.bhyt_review_rules for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

alter table public.bhyt_review_findings enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_review_findings;
create policy qlcl_authenticated_select on public.bhyt_review_findings for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

create or replace function public.qlcl_bhyt_review_summary_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'open', (select count(*) from public.bhyt_review_findings where organization_id = p_organization_id and status = 'OPEN'),
    'high_open', (select count(*) from public.bhyt_review_findings where organization_id = p_organization_id and status = 'OPEN' and risk_level = 'HIGH'),
    'amount_open', coalesce((select sum(amount_at_risk) from public.bhyt_review_findings where organization_id = p_organization_id and status in ('OPEN','EXPLAINED')), 0),
    'amount_rejected', coalesce((select sum(amount_at_risk) from public.bhyt_review_findings where organization_id = p_organization_id and status = 'REJECTED'), 0),
    'by_issue', coalesce((select jsonb_agg(to_jsonb(t) order by t.cnt desc) from (select issue_type, count(*) as cnt, coalesce(sum(amount_at_risk),0) as amount from public.bhyt_review_findings where organization_id = p_organization_id group by issue_type) t), '[]'::jsonb),
    'by_department', coalesce((select jsonb_agg(to_jsonb(t) order by t.cnt desc) from (select department_id, count(*) as cnt, coalesce(sum(amount_at_risk),0) as amount from public.bhyt_review_findings where organization_id = p_organization_id group by department_id) t), '[]'::jsonb));
$$;
revoke all on function public.qlcl_bhyt_review_summary_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_bhyt_review_summary_v1(uuid) to service_role;

insert into public.permissions(code,name,description,module,is_active) values
('bhyt_review.view','Xem sổ rà soát rủi ro BHYT','Xem các ca nghi sai lệch có nguy cơ xuất toán BHYT và tình trạng xử lý trong phạm vi tổ chức.','bhyt_review',true),
('bhyt_review.manage','Quản lý sổ rà soát rủi ro BHYT','Ghi nhận ca sai lệch, cập nhật xử lý (giải trình, điều chỉnh, bị xuất toán) và đóng ca.','bhyt_review',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,module=excluded.module,is_active=true;
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.view'
join public.permissions p_new on p_new.code='bhyt_review.view'
on conflict(role_id,permission_id) do nothing;
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.manage'
join public.permissions p_new on p_new.code='bhyt_review.manage'
on conflict(role_id,permission_id) do nothing;
