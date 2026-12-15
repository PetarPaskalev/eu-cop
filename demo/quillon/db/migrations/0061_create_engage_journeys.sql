-- 0061_create_engage_journeys.sql
-- Author: d.de-vries · 2025-08-28
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table engage.journeys (
  id uuid primary key default gen_random_uuid(),
  name varchar(120) not null,
  trigger_event varchar(80) not null,
  steps jsonb not null default '{}'::jsonb,
  status text not null check (status in ('draft', 'active', 'paused', 'archived')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index journeys_idem_uq on engage.journeys (idempotency_key) where idempotency_key is not null;
create index journeys_created_idx on engage.journeys (created_at desc, id desc) where deleted_at is null;
create index journeys_status_idx on engage.journeys (status) where deleted_at is null;
create trigger journeys_touch before update on engage.journeys for each row execute function util.touch_updated_at();
