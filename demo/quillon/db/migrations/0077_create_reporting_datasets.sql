-- 0077_create_reporting_datasets.sql
-- Author: s.bakker · 2026-01-22
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table reporting.datasets (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  owner_team varchar(60) not null,
  refresh_cron varchar(40) not null,
  row_count integer not null,
  status text not null check (status in ('fresh', 'stale', 'failed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index datasets_idem_uq on reporting.datasets (idempotency_key) where idempotency_key is not null;
create index datasets_created_idx on reporting.datasets (created_at desc, id desc) where deleted_at is null;
create index datasets_status_idx on reporting.datasets (status) where deleted_at is null;
create trigger datasets_touch before update on reporting.datasets for each row execute function util.touch_updated_at();
