-- 0009_create_ledger_ledger_accounts.sql
-- Author: s.bakker · 2025-04-16
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table ledger.ledger_accounts (
  id uuid primary key default gen_random_uuid(),
  code varchar(20) not null,
  name varchar(120) not null,
  kind text not null check (kind in ('asset', 'liability', 'equity', 'income', 'expense')),
  currency char(3) not null,
  status text not null check (status in ('open', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index ledger_accounts_idem_uq on ledger.ledger_accounts (idempotency_key) where idempotency_key is not null;
create index ledger_accounts_created_idx on ledger.ledger_accounts (created_at desc, id desc) where deleted_at is null;
create index ledger_accounts_status_idx on ledger.ledger_accounts (status) where deleted_at is null;
create trigger ledger_accounts_touch before update on ledger.ledger_accounts for each row execute function util.touch_updated_at();
