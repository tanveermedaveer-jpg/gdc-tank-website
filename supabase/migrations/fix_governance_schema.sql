-- Canonical governance schema used by Agent 1 and College Dost AI.
-- Safe to rerun: existing rows and RLS policies are preserved.
create extension if not exists pgcrypto;

create table if not exists public.governance_drafts (
  id uuid primary key default gen_random_uuid(),
  ref_key text not null default ('GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  finding_id text,
  title text not null default '',
  category text not null default 'institution',
  status text not null default 'draft',
  content_en text not null default '',
  content_ur text not null default '',
  content_ps text not null default '',
  summary_en text not null default '',
  summary_ur text not null default '',
  summary_ps text not null default '',
  keywords jsonb not null default '[]'::jsonb,
  notes text not null default '',
  change_reason text not null default '',
  source_label text not null default '',
  source_url text not null default '',
  source_document_ref text not null default '',
  source_checked_date date,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.governance_drafts
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists ref_key text default ('GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  add column if not exists finding_id text,
  add column if not exists title text not null default '',
  add column if not exists category text not null default 'institution',
  add column if not exists status text not null default 'draft',
  add column if not exists content_en text not null default '',
  add column if not exists content_ur text not null default '',
  add column if not exists content_ps text not null default '',
  add column if not exists summary_en text not null default '',
  add column if not exists summary_ur text not null default '',
  add column if not exists summary_ps text not null default '',
  add column if not exists keywords jsonb not null default '[]'::jsonb,
  add column if not exists notes text not null default '',
  add column if not exists change_reason text not null default '',
  add column if not exists source_label text not null default '',
  add column if not exists source_url text not null default '',
  add column if not exists source_document_ref text not null default '',
  add column if not exists source_checked_date date,
  add column if not exists payload jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.governance_kb_records (
  id uuid primary key default gen_random_uuid(),
  ref_key text not null default ('GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  title text not null default '',
  category text not null default 'institution',
  status text not null default 'Verified',
  archived_at timestamptz,
  content_en text not null default '',
  content_ur text not null default '',
  content_ps text not null default '',
  summary_en text not null default '',
  summary_ur text not null default '',
  summary_ps text not null default '',
  keywords jsonb not null default '[]'::jsonb,
  source_label text not null default '',
  source_url text not null default '',
  source_document_ref text not null default '',
  source_checked_date date,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.governance_kb_records
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists ref_key text default ('GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  add column if not exists title text not null default '',
  add column if not exists category text not null default 'institution',
  add column if not exists status text not null default 'Verified',
  add column if not exists archived_at timestamptz,
  add column if not exists content_en text not null default '',
  add column if not exists content_ur text not null default '',
  add column if not exists content_ps text not null default '',
  add column if not exists summary_en text not null default '',
  add column if not exists summary_ur text not null default '',
  add column if not exists summary_ps text not null default '',
  add column if not exists keywords jsonb not null default '[]'::jsonb,
  add column if not exists source_label text not null default '',
  add column if not exists source_url text not null default '',
  add column if not exists source_document_ref text not null default '',
  add column if not exists source_checked_date date,
  add column if not exists payload jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.governance_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action_type text not null default 'governance_action',
  action text not null default 'governance_action',
  summary text not null default '',
  details jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.governance_audit_logs
  add column if not exists action_type text not null default 'governance_action',
  add column if not exists action text not null default 'governance_action',
  add column if not exists summary text not null default '',
  add column if not exists details jsonb not null default '{}'::jsonb,
  add column if not exists metadata jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now();

do $$
declare column_info record;
begin
  for column_info in
    select table_name, column_name, data_type
    from information_schema.columns
    where table_schema = 'public'
      and ((table_name in ('governance_drafts', 'governance_kb_records') and column_name in ('keywords', 'payload'))
        or (table_name = 'governance_audit_logs' and column_name in ('details', 'metadata')))
      and data_type <> 'jsonb'
  loop
    execute format('alter table public.%I alter column %I drop default', column_info.table_name, column_info.column_name);
    execute format('alter table public.%I alter column %I type jsonb using to_jsonb(%I)', column_info.table_name, column_info.column_name, column_info.column_name);
    execute format('alter table public.%I alter column %I set default %L::jsonb', column_info.table_name, column_info.column_name, case when column_info.column_name = 'keywords' then '[]' else '{}' end);
  end loop;
end;
$$;

alter table public.governance_drafts alter column id set default gen_random_uuid();
alter table public.governance_kb_records alter column id set default gen_random_uuid();
alter table public.governance_audit_logs alter column id set default gen_random_uuid();
update public.governance_drafts set id = gen_random_uuid() where id is null;
update public.governance_kb_records set id = gen_random_uuid() where id is null;
update public.governance_audit_logs set id = gen_random_uuid() where id is null;
alter table public.governance_drafts alter column id set not null;
alter table public.governance_kb_records alter column id set not null;
alter table public.governance_audit_logs alter column id set not null;

create or replace function public.governance_sync_audit_fields()
returns trigger language plpgsql as $$
begin
  if nullif(new.action_type, '') is null or (new.action_type = 'governance_action' and nullif(new.action, '') is not null and new.action <> 'governance_action') then
    new.action_type := coalesce(nullif(new.action, ''), 'governance_action');
  end if;
  if nullif(new.action, '') is null or (new.action = 'governance_action' and new.action_type <> 'governance_action') then
    new.action := new.action_type;
  end if;
  new.details := coalesce(new.details, '{}'::jsonb);
  new.metadata := coalesce(new.metadata, '{}'::jsonb);
  new.summary := coalesce(nullif(new.summary, ''), new.details ->> 'summary', new.metadata ->> 'summary', '');
  return new;
end;
$$;

drop trigger if exists governance_audit_sync_fields on public.governance_audit_logs;
create trigger governance_audit_sync_fields
before insert or update on public.governance_audit_logs
for each row execute function public.governance_sync_audit_fields();

create or replace function public.governance_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists governance_drafts_set_updated_at on public.governance_drafts;
create trigger governance_drafts_set_updated_at before update on public.governance_drafts
for each row execute function public.governance_set_updated_at();
drop trigger if exists governance_kb_records_set_updated_at on public.governance_kb_records;
create trigger governance_kb_records_set_updated_at before update on public.governance_kb_records
for each row execute function public.governance_set_updated_at();

create or replace function public.governance_set_ref_key()
returns trigger language plpgsql as $$
begin
  if new.ref_key is null or btrim(new.ref_key) = '' then
    new.ref_key := 'GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  end if;
  return new;
end;
$$;

drop trigger if exists governance_drafts_set_ref_key on public.governance_drafts;
create trigger governance_drafts_set_ref_key before insert or update on public.governance_drafts
for each row execute function public.governance_set_ref_key();
drop trigger if exists governance_kb_records_set_ref_key on public.governance_kb_records;
create trigger governance_kb_records_set_ref_key before insert or update on public.governance_kb_records
for each row execute function public.governance_set_ref_key();

alter table public.governance_drafts alter column ref_key drop default;
alter table public.governance_drafts alter column ref_key type text using ref_key::text;
alter table public.governance_drafts alter column ref_key set default ('GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)));
alter table public.governance_kb_records alter column ref_key drop default;
alter table public.governance_kb_records alter column ref_key type text using ref_key::text;
alter table public.governance_kb_records alter column ref_key set default ('GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)));

update public.governance_drafts set ref_key = 'GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)) where ref_key is null or btrim(ref_key) = '';
update public.governance_kb_records set ref_key = 'GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)) where ref_key is null or btrim(ref_key) = '';
with duplicates as (
  select ctid, row_number() over (partition by ref_key order by created_at, ctid) as duplicate_number
  from public.governance_drafts
)
update public.governance_drafts as records
set ref_key = 'GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
from duplicates where records.ctid = duplicates.ctid and duplicates.duplicate_number > 1;
with duplicates as (
  select ctid, row_number() over (partition by ref_key order by created_at, ctid) as duplicate_number
  from public.governance_kb_records
)
update public.governance_kb_records as records
set ref_key = 'GOV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
from duplicates where records.ctid = duplicates.ctid and duplicates.duplicate_number > 1;
alter table public.governance_drafts alter column ref_key set not null;
alter table public.governance_kb_records alter column ref_key set not null;

update public.governance_drafts set status = 'draft'
where status not in ('draft', 'pending_review', 'pending', 'approved', 'rejected', 'published');
alter table public.governance_drafts drop constraint if exists governance_drafts_status_check;
alter table public.governance_drafts add constraint governance_drafts_status_check
  check (status in ('draft', 'pending_review', 'pending', 'approved', 'rejected', 'published'));

create unique index if not exists governance_drafts_ref_key_uidx on public.governance_drafts (ref_key);
create unique index if not exists governance_kb_records_ref_key_uidx on public.governance_kb_records (ref_key);
create unique index if not exists governance_drafts_id_uidx on public.governance_drafts (id);
create unique index if not exists governance_kb_records_id_uidx on public.governance_kb_records (id);
create unique index if not exists governance_audit_logs_id_uidx on public.governance_audit_logs (id);
create index if not exists governance_drafts_status_created_idx on public.governance_drafts (status, created_at desc);
create index if not exists governance_audit_logs_created_idx on public.governance_audit_logs (created_at desc);

alter table public.governance_kb_records enable row level security;
alter table public.governance_drafts enable row level security;
alter table public.governance_audit_logs enable row level security;

do $$
declare existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('governance_kb_records', 'governance_drafts', 'governance_audit_logs')
  loop
    execute format('drop policy %I on %I.%I', existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end;
$$;

create policy governance_kb_public_verified_read on public.governance_kb_records
for select to anon, authenticated
using (
  (status = 'Verified' and archived_at is null)
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff'))
);
create policy governance_kb_admin_manage on public.governance_kb_records
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff')));

create policy governance_drafts_admin_manage on public.governance_drafts
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff')));

create policy governance_audit_admin_manage on public.governance_audit_logs
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff')));

grant select on public.governance_kb_records to anon, authenticated;
grant select, insert, update, delete on public.governance_kb_records to authenticated;
grant select, insert, update, delete on public.governance_drafts to authenticated;
grant select, insert, update, delete on public.governance_audit_logs to authenticated;

notify pgrst, 'reload schema';
