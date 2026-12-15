-- 0024_create_budgeting_categories.sql
-- Author: j.krause · 2025-01-13
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table budgeting.categories (
  id uuid primary key default gen_random_uuid(),
  key varchar(40) not null,
  label_key varchar(80) not null,
  group_key varchar(40) not null,
  icon varchar(40) not null,
  sort_order integer not null,
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index categories_idem_uq on budgeting.categories (idempotency_key) where idempotency_key is not null;
create index categories_created_idx on budgeting.categories (created_at desc, id desc) where deleted_at is null;
create trigger categories_touch before update on budgeting.categories for each row execute function util.touch_updated_at();
