-- 0114_goals_status_history.sql
-- Author: s.bakker · 2026-10-27
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table savings.goals_status_history (
  id bigserial primary key,
  goal_id uuid not null references savings.goals (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index goals_status_history_fk_idx on savings.goals_status_history (goal_id, changed_at desc);

create or replace function savings.goals_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into savings.goals_status_history (goal_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger goals_status_audit after update of status on savings.goals
  for each row execute function savings.goals_record_status();
