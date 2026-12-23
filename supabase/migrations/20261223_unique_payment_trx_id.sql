begin;

-- Normalize legacy formatting before applying strict validation and uniqueness.
update public.payments
set trx_id = regexp_replace(btrim(trx_id), '[^0-9]', '', 'g')
where trx_id is not null
  and trx_id is distinct from regexp_replace(btrim(trx_id), '[^0-9]', '', 'g');

do $$
begin
  if exists (select 1 from public.payments where trx_id is null or trx_id !~ '^[0-9]{11}$') then
    raise exception 'Cannot enforce payment TRX ID rules: resolve NULL or non-11-digit payments.trx_id values first.';
  end if;
  if exists (select trx_id from public.payments group by trx_id having count(*) > 1) then
    raise exception 'Cannot enforce unique payment TRX IDs: resolve duplicate payments.trx_id rows first.';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.payments'::regclass and conname = 'payments_trx_id_format_check'
  ) then
    alter table public.payments
      add constraint payments_trx_id_format_check check (trx_id ~ '^[0-9]{11}$');
  end if;
end $$;

create unique index if not exists payments_trx_id_unique_idx
  on public.payments (trx_id);

notify pgrst, 'reload schema';
commit;
