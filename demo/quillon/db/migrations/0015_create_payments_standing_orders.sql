-- 0015_create_payments_standing_orders.sql
-- Author: d.de-vries · 2025-10-26
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table payments.standing_orders (
  id uuid primary key default gen_random_uuid(),
  source_account_id uuid not null,
  beneficiary_id uuid not null,
  amount_cents bigint not null,
  currency char(3) not null,
  interval text not null check (interval in ('weekly', 'monthly', 'quarterly')),
  next_run_on date not null,
  end_on date,
  status text not null check (status in ('active', 'paused', 'ended')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index standing_orders_idem_uq on payments.standing_orders (idempotency_key) where idempotency_key is not null;
create index standing_orders_created_idx on payments.standing_orders (created_at desc, id desc) where deleted_at is null;
create index standing_orders_source_account_id_idx on payments.standing_orders (source_account_id) where deleted_at is null;
create index standing_orders_beneficiary_id_idx on payments.standing_orders (beneficiary_id) where deleted_at is null;
create index standing_orders_status_idx on payments.standing_orders (status) where deleted_at is null;
create trigger standing_orders_touch before update on payments.standing_orders for each row execute function util.touch_updated_at();
