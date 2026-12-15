-- 0031_create_open_banking_ais_consents.sql
-- Author: k.neumann · 2025-02-06
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table open_banking.ais_consents (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null,
  granted_at timestamptz not null,
  valid_until date not null,
  scopes jsonb not null default '[]'::jsonb,
  status text not null check (status in ('valid', 'expired', 'revoked')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index ais_consents_idem_uq on open_banking.ais_consents (idempotency_key) where idempotency_key is not null;
create index ais_consents_created_idx on open_banking.ais_consents (created_at desc, id desc) where deleted_at is null;
create index ais_consents_connection_id_idx on open_banking.ais_consents (connection_id) where deleted_at is null;
create index ais_consents_status_idx on open_banking.ais_consents (status) where deleted_at is null;
create trigger ais_consents_touch before update on open_banking.ais_consents for each row execute function util.touch_updated_at();
