-- 0071_create_tax_reports_annual_statements.sql
-- Author: j.krause · 2026-04-28
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table tax_reports.annual_statements (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  tax_year integer not null,
  interest_cents bigint not null,
  withheld_cents bigint not null,
  currency char(3) not null,
  generated_at timestamptz,
  status text not null check (status in ('pending', 'generated', 'delivered')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index annual_statements_idem_uq on tax_reports.annual_statements (idempotency_key) where idempotency_key is not null;
create index annual_statements_created_idx on tax_reports.annual_statements (created_at desc, id desc) where deleted_at is null;
create index annual_statements_profile_id_idx on tax_reports.annual_statements (profile_id) where deleted_at is null;
create index annual_statements_status_idx on tax_reports.annual_statements (status) where deleted_at is null;
create trigger annual_statements_touch before update on tax_reports.annual_statements for each row execute function util.touch_updated_at();
