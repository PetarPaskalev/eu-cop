-- 0102_merchants_status_history.sql
-- Author: r.visser · 2026-05-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table merchants.merchants_status_history (
  id bigserial primary key,
  merchant_id uuid not null references merchants.merchants (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index merchants_status_history_fk_idx on merchants.merchants_status_history (merchant_id, changed_at desc);

create or replace function merchants.merchants_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into merchants.merchants_status_history (merchant_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger merchants_status_audit after update of status on merchants.merchants
  for each row execute function merchants.merchants_record_status();
