-- Giao việc công văn đến cho KHOA/PHÒNG (người dùng chọn khoa/phòng chủ trì và phối hợp).
-- Việc cũ giao cho người vẫn giữ nguyên: lead_user_id nay không bắt buộc, nhưng phải có chủ trì là người HOẶC khoa/phòng.
alter table public.incoming_document_tasks
  add column if not exists lead_department_id uuid references public.departments(id),
  add column if not exists collaborating_department_ids uuid[] not null default '{}'::uuid[];
alter table public.incoming_document_tasks alter column lead_user_id drop not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='incoming_document_tasks_lead_present_chk') then
    alter table public.incoming_document_tasks add constraint incoming_document_tasks_lead_present_chk check (lead_user_id is not null or lead_department_id is not null);
  end if;
end $$;
create index if not exists incoming_document_tasks_lead_department_idx on public.incoming_document_tasks(lead_department_id);
