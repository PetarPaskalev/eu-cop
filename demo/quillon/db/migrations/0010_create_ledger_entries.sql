-- 0010_create_ledger_entries.sql
-- Author: j.krause · 2025-11-27
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table ledger.entries (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null,
  ledger_account_id uuid not null,
  direction text not null check (direction in ('debit', 'credit')),
  amount_cents bigint not null,
  currency char(3) not null,
  booked_at timestamptz not null,
  value_date date not null,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index entries_idem_uq on ledger.entries (idempotency_key) where idempotency_key is not null;
create index entries_created_idx on ledger.entries (created_at desc, id desc) where deleted_at is null;
create index entries_journal_id_idx on ledger.entries (journal_id) where deleted_at is null;
create index entries_ledger_account_id_idx on ledger.entries (ledger_account_id) where deleted_at is null;
create trigger entries_touch before update on ledger.entries for each row execute function util.touch_updated_at();
