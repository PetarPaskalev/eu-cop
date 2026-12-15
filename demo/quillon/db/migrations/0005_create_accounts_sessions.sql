-- 0005_create_accounts_sessions.sql
-- Author: s.bakker · 2025-12-28
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table accounts.sessions (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null,
  profile_id uuid not null,
  auth_method text not null check (auth_method in ('passkey', 'password', 'magic_link')),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  status text not null check (status in ('active', 'expired', 'revoked')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index sessions_idem_uq on accounts.sessions (idempotency_key) where idempotency_key is not null;
create index sessions_created_idx on accounts.sessions (created_at desc, id desc) where deleted_at is null;
create index sessions_device_id_idx on accounts.sessions (device_id) where deleted_at is null;
create index sessions_profile_id_idx on accounts.sessions (profile_id) where deleted_at is null;
create index sessions_status_idx on accounts.sessions (status) where deleted_at is null;
create trigger sessions_touch before update on accounts.sessions for each row execute function util.touch_updated_at();
