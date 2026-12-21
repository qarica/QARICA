create table public.hsba_morbidity_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  cohort text not null check (cohort in ('DISCHARGE','OUTPATIENT')),
  period_label text not null check (length(period_label) between 1 and 150),
  period_confirmed boolean not null,
  notes text not null default '' check (length(notes)<=2000),
  source_filename text not null check (length(source_filename) between 1 and 255),
  reported_total bigint check (reported_total is null or (cohort='OUTPATIENT' and reported_total>=0)),
  rows jsonb not null check (jsonb_typeof(rows)='array' and jsonb_array_length(rows) between 1 and 5000),
  unique (organization_id,cohort,period_label),
  check (period_confirmed or length(trim(notes))>0)
);
alter table public.hsba_morbidity_reports enable row level security;
revoke all on public.hsba_morbidity_reports from public, anon, authenticated, service_role;
grant select, insert on public.hsba_morbidity_reports to service_role;
create index hsba_morbidity_reports_org_created_idx on public.hsba_morbidity_reports(organization_id,created_at desc);
