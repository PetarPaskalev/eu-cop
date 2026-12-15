-- 0025_create_budgeting_category_rules.sql
-- Author: d.de-vries · 2025-08-24
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table budgeting.category_rules (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  match_field text not null check (match_field in ('merchant', 'description', 'iban')),
  pattern varchar(120) not null,
  category_id uuid not null,
  priority integer not null,
  status text not null check (status in ('active', 'disabled')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index category_rules_idem_uq on budgeting.category_rules (idempotency_key) where idempotency_key is not null;
create index category_rules_created_idx on budgeting.category_rules (created_at desc, id desc) where deleted_at is null;
create index category_rules_profile_id_idx on budgeting.category_rules (profile_id) where deleted_at is null;
create index category_rules_category_id_idx on budgeting.category_rules (category_id) where deleted_at is null;
create index category_rules_status_idx on budgeting.category_rules (status) where deleted_at is null;
create trigger category_rules_touch before update on budgeting.category_rules for each row execute function util.touch_updated_at();
