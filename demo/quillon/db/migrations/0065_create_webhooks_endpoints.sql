-- 0065_create_webhooks_endpoints.sql
-- Author: m.wagner · 2025-12-16
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table webhooks.endpoints (
  id uuid primary key default gen_random_uuid(),
  owner_tenant_id uuid not null,
  url text not null,
  secret_ref varchar(80) not null,
  event_types jsonb not null default '[]'::jsonb,
  status text not null check (status in ('active', 'paused', 'disabled')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index endpoints_idem_uq on webhooks.endpoints (idempotency_key) where idempotency_key is not null;
create index endpoints_created_idx on webhooks.endpoints (created_at desc, id desc) where deleted_at is null;
create index endpoints_owner_tenant_id_idx on webhooks.endpoints (owner_tenant_id) where deleted_at is null;
create index endpoints_status_idx on webhooks.endpoints (status) where deleted_at is null;
create trigger endpoints_touch before update on webhooks.endpoints for each row execute function util.touch_updated_at();
