-- 0064_create_scheduler_job_runs.sql
-- Author: d.de-vries · 2025-05-05
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table scheduler.job_runs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  attempt integer not null,
  status text not null check (status in ('running', 'succeeded', 'failed', 'timed_out')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index job_runs_idem_uq on scheduler.job_runs (idempotency_key) where idempotency_key is not null;
create index job_runs_created_idx on scheduler.job_runs (created_at desc, id desc) where deleted_at is null;
create index job_runs_job_id_idx on scheduler.job_runs (job_id) where deleted_at is null;
create index job_runs_status_idx on scheduler.job_runs (status) where deleted_at is null;
create trigger job_runs_touch before update on scheduler.job_runs for each row execute function util.touch_updated_at();
