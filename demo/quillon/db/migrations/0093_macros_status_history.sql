-- 0093_macros_status_history.sql
-- Author: m.wagner · 2026-04-06
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table support_desk.macros_status_history (
  id bigserial primary key,
  macro_id uuid not null references support_desk.macros (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index macros_status_history_fk_idx on support_desk.macros_status_history (macro_id, changed_at desc);

create or replace function support_desk.macros_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into support_desk.macros_status_history (macro_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger macros_status_audit after update of status on support_desk.macros
  for each row execute function support_desk.macros_record_status();
