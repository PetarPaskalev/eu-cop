-- 0072_create_fraud_alerts.sql
-- Author: r.visser · 2026-09-13
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table fraud.alerts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null,
  rule_id uuid not null,
  severity text not null check (severity in ('low', 'medium', 'high')),
  raised_at timestamptz not null,
  analyst_id uuid,
  status text not null check (status in ('open', 'investigating', 'dismissed', 'escalated')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index alerts_idem_uq on fraud.alerts (idempotency_key) where idempotency_key is not null;
create index alerts_created_idx on fraud.alerts (created_at desc, id desc) where deleted_at is null;
create index alerts_transaction_id_idx on fraud.alerts (transaction_id) where deleted_at is null;
create index alerts_rule_id_idx on fraud.alerts (rule_id) where deleted_at is null;
create index alerts_status_idx on fraud.alerts (status) where deleted_at is null;
create trigger alerts_touch before update on fraud.alerts for each row execute function util.touch_updated_at();
