-- 0069_create_partner_gateway_webhook_configs.sql
-- Author: r.visser · 2025-04-04
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table partner_gateway.webhook_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  url text not null,
  events jsonb not null default '[]'::jsonb,
  signing_key_ref varchar(80) not null,
  status text not null check (status in ('active', 'failing', 'disabled')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index webhook_configs_idem_uq on partner_gateway.webhook_configs (idempotency_key) where idempotency_key is not null;
create index webhook_configs_created_idx on partner_gateway.webhook_configs (created_at desc, id desc) where deleted_at is null;
create index webhook_configs_tenant_id_idx on partner_gateway.webhook_configs (tenant_id) where deleted_at is null;
create index webhook_configs_status_idx on partner_gateway.webhook_configs (status) where deleted_at is null;
create trigger webhook_configs_touch before update on partner_gateway.webhook_configs for each row execute function util.touch_updated_at();
