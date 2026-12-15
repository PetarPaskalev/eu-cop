-- 0054_create_support_desk_sla_policies.sql
-- Author: j.krause · 2025-07-07
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table support_desk.sla_policies (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  priority text not null check (priority in ('low', 'normal', 'high', 'urgent')),
  first_response_minutes integer not null,
  resolution_minutes integer not null,
  status text not null check (status in ('active', 'inactive')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index sla_policies_idem_uq on support_desk.sla_policies (idempotency_key) where idempotency_key is not null;
create index sla_policies_created_idx on support_desk.sla_policies (created_at desc, id desc) where deleted_at is null;
create index sla_policies_status_idx on support_desk.sla_policies (status) where deleted_at is null;
create trigger sla_policies_touch before update on support_desk.sla_policies for each row execute function util.touch_updated_at();
