-- 0012_create_ledger_balances.sql
-- Author: l.hoffmann · 2025-01-21
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table ledger.balances (
  id uuid primary key default gen_random_uuid(),
  ledger_account_id uuid not null,
  as_of date not null,
  available_cents bigint not null,
  booked_cents bigint not null,
  currency char(3) not null,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index balances_idem_uq on ledger.balances (idempotency_key) where idempotency_key is not null;
create index balances_created_idx on ledger.balances (created_at desc, id desc) where deleted_at is null;
create index balances_ledger_account_id_idx on ledger.balances (ledger_account_id) where deleted_at is null;
create trigger balances_touch before update on ledger.balances for each row execute function util.touch_updated_at();
