-- 0066_create_partner_gateway_tenants.sql
-- Author: s.bakker · 2025-07-27
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table partner_gateway.tenants (
  id uuid primary key default gen_random_uuid(),
  legal_name varchar(160) not null,
  country char(2) not null,
  bic varchar(11) not null,
  status text not null check (status in ('prospect', 'onboarding', 'live', 'suspended')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index tenants_idem_uq on partner_gateway.tenants (idempotency_key) where idempotency_key is not null;
create index tenants_created_idx on partner_gateway.tenants (created_at desc, id desc) where deleted_at is null;
create index tenants_status_idx on partner_gateway.tenants (status) where deleted_at is null;
create trigger tenants_touch before update on partner_gateway.tenants for each row execute function util.touch_updated_at();
