-- 0115_job_runs_status_history.sql
-- Author: j.krause · 2026-04-12
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table scheduler.job_runs_status_history (
  id bigserial primary key,
  job_run_id uuid not null references scheduler.job_runs (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index job_runs_status_history_fk_idx on scheduler.job_runs_status_history (job_run_id, changed_at desc);

create or replace function scheduler.job_runs_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into scheduler.job_runs_status_history (job_run_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger job_runs_status_audit after update of status on scheduler.job_runs
  for each row execute function scheduler.job_runs_record_status();
