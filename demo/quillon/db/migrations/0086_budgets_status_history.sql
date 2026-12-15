-- 0086_budgets_status_history.sql
-- Author: m.wagner · 2026-02-27
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table budgeting.budgets_status_history (
  id bigserial primary key,
  budget_id uuid not null references budgeting.budgets (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index budgets_status_history_fk_idx on budgeting.budgets_status_history (budget_id, changed_at desc);

create or replace function budgeting.budgets_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into budgeting.budgets_status_history (budget_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger budgets_status_audit after update of status on budgeting.budgets
  for each row execute function budgeting.budgets_record_status();
