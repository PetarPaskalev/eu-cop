-- 0004_create_accounts_devices.sql
-- Author: d.de-vries · 2025-05-17
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table accounts.devices (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  platform text not null check (platform in ('ios', 'android', 'web')),
  os_version varchar(20) not null,
  app_version varchar(20) not null,
  push_capable boolean not null default false,
  last_seen_at timestamptz not null,
  trusted boolean not null default false,
  status text not null check (status in ('pending', 'trusted', 'revoked')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index devices_idem_uq on accounts.devices (idempotency_key) where idempotency_key is not null;
create index devices_created_idx on accounts.devices (created_at desc, id desc) where deleted_at is null;
create index devices_profile_id_idx on accounts.devices (profile_id) where deleted_at is null;
create index devices_status_idx on accounts.devices (status) where deleted_at is null;
create trigger devices_touch before update on accounts.devices for each row execute function util.touch_updated_at();
