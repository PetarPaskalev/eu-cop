-- 0028_create_savings_vaults.sql
-- Author: d.de-vries · 2025-05-01
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table savings.vaults (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  iban varchar(34),
  interest_bps integer not null,
  opened_on date not null,
  status text not null check (status in ('open', 'closing', 'closed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index vaults_idem_uq on savings.vaults (idempotency_key) where idempotency_key is not null;
create index vaults_created_idx on savings.vaults (created_at desc, id desc) where deleted_at is null;
create index vaults_profile_id_idx on savings.vaults (profile_id) where deleted_at is null;
create index vaults_status_idx on savings.vaults (status) where deleted_at is null;
create trigger vaults_touch before update on savings.vaults for each row execute function util.touch_updated_at();
