-- 0063_create_scheduler_jobs.sql
-- Author: j.krause · 2025-10-22
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table scheduler.jobs (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  cron varchar(40) not null,
  timezone varchar(40) not null,
  target_service varchar(60) not null,
  payload jsonb not null default '{}'::jsonb,
  enabled boolean not null default false,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index jobs_idem_uq on scheduler.jobs (idempotency_key) where idempotency_key is not null;
create index jobs_created_idx on scheduler.jobs (created_at desc, id desc) where deleted_at is null;
create trigger jobs_touch before update on scheduler.jobs for each row execute function util.touch_updated_at();
