-- 0084_queues_status_history.sql
-- Author: j.krause · 2026-03-01
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table telephony.queues_status_history (
  id bigserial primary key,
  queue_id uuid not null references telephony.queues (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index queues_status_history_fk_idx on telephony.queues_status_history (queue_id, changed_at desc);

create or replace function telephony.queues_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into telephony.queues_status_history (queue_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger queues_status_audit after update of status on telephony.queues
  for each row execute function telephony.queues_record_status();
