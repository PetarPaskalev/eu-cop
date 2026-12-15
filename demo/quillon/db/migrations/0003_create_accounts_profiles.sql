-- 0003_create_accounts_profiles.sql
-- Author: r.visser · 2025-10-06
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table accounts.profiles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  display_name varchar(80) not null,
  preferred_locale varchar(5) not null,
  timezone varchar(40) not null,
  home_market char(2) not null,
  status text not null check (status in ('active', 'suspended', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index profiles_idem_uq on accounts.profiles (idempotency_key) where idempotency_key is not null;
create index profiles_created_idx on accounts.profiles (created_at desc, id desc) where deleted_at is null;
create index profiles_customer_id_idx on accounts.profiles (customer_id) where deleted_at is null;
create index profiles_status_idx on accounts.profiles (status) where deleted_at is null;
create trigger profiles_touch before update on accounts.profiles for each row execute function util.touch_updated_at();
