-- 0016_create_cards_cards.sql
-- Author: d.de-vries · 2025-05-09
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table cards.cards (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  product text not null check (product in ('debit_virtual', 'debit_physical', 'debit_metal')),
  last4 varchar(4) not null,
  expiry_month integer not null,
  expiry_year integer not null,
  network text not null check (network in ('mastercard', 'visa')),
  status text not null check (status in ('ordered', 'active', 'frozen', 'blocked', 'expired')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index cards_idem_uq on cards.cards (idempotency_key) where idempotency_key is not null;
create index cards_created_idx on cards.cards (created_at desc, id desc) where deleted_at is null;
create index cards_account_id_idx on cards.cards (account_id) where deleted_at is null;
create index cards_status_idx on cards.cards (status) where deleted_at is null;
create trigger cards_touch before update on cards.cards for each row execute function util.touch_updated_at();
