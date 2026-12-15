-- 0067_create_partner_gateway_api_clients.sql
-- Author: m.wagner · 2025-02-10
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table partner_gateway.api_clients (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  client_name varchar(80) not null,
  scopes jsonb not null default '[]'::jsonb,
  rotated_at timestamptz,
  status text not null check (status in ('active', 'rotating', 'revoked')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index api_clients_idem_uq on partner_gateway.api_clients (idempotency_key) where idempotency_key is not null;
create index api_clients_created_idx on partner_gateway.api_clients (created_at desc, id desc) where deleted_at is null;
create index api_clients_tenant_id_idx on partner_gateway.api_clients (tenant_id) where deleted_at is null;
create index api_clients_status_idx on partner_gateway.api_clients (status) where deleted_at is null;
create trigger api_clients_touch before update on partner_gateway.api_clients for each row execute function util.touch_updated_at();
