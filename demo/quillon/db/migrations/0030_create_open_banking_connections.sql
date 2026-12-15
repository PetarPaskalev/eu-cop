-- 0030_create_open_banking_connections.sql
-- Author: m.wagner · 2025-07-23
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table open_banking.connections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  institution_id uuid not null,
  external_ref varchar(80) not null,
  last_synced_at timestamptz,
  status text not null check (status in ('pending', 'active', 'expired', 'revoked')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index connections_idem_uq on open_banking.connections (idempotency_key) where idempotency_key is not null;
create index connections_created_idx on open_banking.connections (created_at desc, id desc) where deleted_at is null;
create index connections_profile_id_idx on open_banking.connections (profile_id) where deleted_at is null;
create index connections_institution_id_idx on open_banking.connections (institution_id) where deleted_at is null;
create index connections_status_idx on open_banking.connections (status) where deleted_at is null;
create trigger connections_touch before update on open_banking.connections for each row execute function util.touch_updated_at();
