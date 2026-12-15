-- 0006_create_accounts_addresses.sql
-- Author: r.visser · 2025-07-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table accounts.addresses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  line1 varchar(120) not null,
  line2 varchar(120),
  postal_code varchar(12) not null,
  city varchar(80) not null,
  country char(2) not null,
  kind text not null check (kind in ('residential', 'billing', 'delivery')),
  verified_at timestamptz,
  status text not null check (status in ('unverified', 'verified', 'superseded')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index addresses_idem_uq on accounts.addresses (idempotency_key) where idempotency_key is not null;
create index addresses_created_idx on accounts.addresses (created_at desc, id desc) where deleted_at is null;
create index addresses_profile_id_idx on accounts.addresses (profile_id) where deleted_at is null;
create index addresses_status_idx on accounts.addresses (status) where deleted_at is null;
create trigger addresses_touch before update on accounts.addresses for each row execute function util.touch_updated_at();
