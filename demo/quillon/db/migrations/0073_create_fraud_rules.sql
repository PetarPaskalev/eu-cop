-- 0073_create_fraud_rules.sql
-- Author: r.visser · 2026-03-26
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table fraud.rules (
  id uuid primary key default gen_random_uuid(),
  code varchar(40) not null,
  description text not null,
  expression text not null,
  enabled boolean not null default false,
  version integer not null,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index rules_idem_uq on fraud.rules (idempotency_key) where idempotency_key is not null;
create index rules_created_idx on fraud.rules (created_at desc, id desc) where deleted_at is null;
create trigger rules_touch before update on fraud.rules for each row execute function util.touch_updated_at();
