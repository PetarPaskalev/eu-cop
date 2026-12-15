-- 0120_alerts_status_history.sql
-- Author: j.krause · 2026-07-21
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table fraud.alerts_status_history (
  id bigserial primary key,
  alert_id uuid not null references fraud.alerts (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index alerts_status_history_fk_idx on fraud.alerts_status_history (alert_id, changed_at desc);

create or replace function fraud.alerts_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into fraud.alerts_status_history (alert_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger alerts_status_audit after update of status on fraud.alerts
  for each row execute function fraud.alerts_record_status();
