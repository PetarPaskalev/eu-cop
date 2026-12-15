-- 0070_create_partner_gateway_usage_records.sql
-- Author: j.krause · 2026-10-15
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table partner_gateway.usage_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  period varchar(7) not null,
  api_calls integer not null,
  active_end_users integer not null,
  status text not null check (status in ('open', 'closed', 'invoiced')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index usage_records_idem_uq on partner_gateway.usage_records (idempotency_key) where idempotency_key is not null;
create index usage_records_created_idx on partner_gateway.usage_records (created_at desc, id desc) where deleted_at is null;
create index usage_records_tenant_id_idx on partner_gateway.usage_records (tenant_id) where deleted_at is null;
create index usage_records_status_idx on partner_gateway.usage_records (status) where deleted_at is null;
create trigger usage_records_touch before update on partner_gateway.usage_records for each row execute function util.touch_updated_at();
