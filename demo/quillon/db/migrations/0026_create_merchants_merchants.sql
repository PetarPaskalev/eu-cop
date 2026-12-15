-- 0026_create_merchants_merchants.sql
-- Author: m.wagner · 2025-03-07
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table merchants.merchants (
  id uuid primary key default gen_random_uuid(),
  display_name varchar(120) not null,
  legal_name varchar(160) not null,
  mcc varchar(4) not null,
  country char(2) not null,
  website text,
  status text not null check (status in ('unverified', 'verified', 'merged')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index merchants_idem_uq on merchants.merchants (idempotency_key) where idempotency_key is not null;
create index merchants_created_idx on merchants.merchants (created_at desc, id desc) where deleted_at is null;
create index merchants_status_idx on merchants.merchants (status) where deleted_at is null;
create trigger merchants_touch before update on merchants.merchants for each row execute function util.touch_updated_at();
