-- 0035_create_lending_core_installments.sql
-- Author: l.hoffmann · 2025-06-22
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table lending_core.installments (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  sequence integer not null,
  due_on date not null,
  amount_cents bigint not null,
  paid_cents bigint not null,
  paid_at timestamptz,
  status text not null check (status in ('scheduled', 'due', 'paid', 'late', 'waived')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index installments_idem_uq on lending_core.installments (idempotency_key) where idempotency_key is not null;
create index installments_created_idx on lending_core.installments (created_at desc, id desc) where deleted_at is null;
create index installments_plan_id_idx on lending_core.installments (plan_id) where deleted_at is null;
create index installments_status_idx on lending_core.installments (status) where deleted_at is null;
create trigger installments_touch before update on lending_core.installments for each row execute function util.touch_updated_at();
