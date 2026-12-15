-- 0011_create_ledger_journals.sql
-- Author: d.de-vries · 2025-06-10
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table ledger.journals (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('payments', 'cards', 'lending', 'billing', 'fx', 'manual')),
  external_ref varchar(64) not null,
  posted_at timestamptz,
  status text not null check (status in ('pending', 'posted', 'reversed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index journals_idem_uq on ledger.journals (idempotency_key) where idempotency_key is not null;
create index journals_created_idx on ledger.journals (created_at desc, id desc) where deleted_at is null;
create index journals_status_idx on ledger.journals (status) where deleted_at is null;
create trigger journals_touch before update on ledger.journals for each row execute function util.touch_updated_at();
