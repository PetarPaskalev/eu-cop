-- 0060_create_engage_templates.sql
-- Author: d.de-vries · 2025-01-17
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table engage.templates (
  id uuid primary key default gen_random_uuid(),
  key varchar(80) not null,
  channel text not null check (channel in ('push', 'in_app', 'email')),
  locale varchar(5) not null,
  subject varchar(200),
  body text not null,
  version integer not null,
  status text not null check (status in ('draft', 'in_review', 'published', 'retired')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index templates_idem_uq on engage.templates (idempotency_key) where idempotency_key is not null;
create index templates_created_idx on engage.templates (created_at desc, id desc) where deleted_at is null;
create index templates_status_idx on engage.templates (status) where deleted_at is null;
create trigger templates_touch before update on engage.templates for each row execute function util.touch_updated_at();
