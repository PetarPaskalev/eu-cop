-- 0074_create_fraud_cases.sql
-- Author: r.visser · 2026-08-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table fraud.cases (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null,
  opened_by uuid not null,
  summary text not null,
  status text not null check (status in ('open', 'pending_info', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index cases_idem_uq on fraud.cases (idempotency_key) where idempotency_key is not null;
create index cases_created_idx on fraud.cases (created_at desc, id desc) where deleted_at is null;
create index cases_alert_id_idx on fraud.cases (alert_id) where deleted_at is null;
create index cases_opened_by_idx on fraud.cases (opened_by) where deleted_at is null;
create index cases_status_idx on fraud.cases (status) where deleted_at is null;
create trigger cases_touch before update on fraud.cases for each row execute function util.touch_updated_at();
