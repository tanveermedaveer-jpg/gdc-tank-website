-- Add reversible admin-only hiding for approved governance knowledge.
alter table public.governance_kb_records
  add column if not exists archived_at timestamptz;

create index if not exists governance_kb_active_updated_idx
  on public.governance_kb_records (updated_at desc)
  where status = 'Verified' and archived_at is null;

drop policy if exists governance_kb_public_verified_read on public.governance_kb_records;
create policy governance_kb_public_verified_read on public.governance_kb_records
for select to anon, authenticated
using (
  (status = 'Verified' and archived_at is null)
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'staff'))
);

notify pgrst, 'reload schema';
