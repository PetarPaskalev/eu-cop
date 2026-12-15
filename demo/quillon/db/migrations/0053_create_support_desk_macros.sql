-- 0053_create_support_desk_macros.sql
-- Author: j.krause · 2025-12-24
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table support_desk.macros (
  id uuid primary key default gen_random_uuid(),
  title varchar(120) not null,
  body text not null,
  locale varchar(5) not null,
  status text not null check (status in ('active', 'archived')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index macros_idem_uq on support_desk.macros (idempotency_key) where idempotency_key is not null;
create index macros_created_idx on support_desk.macros (created_at desc, id desc) where deleted_at is null;
create index macros_status_idx on support_desk.macros (status) where deleted_at is null;
create trigger macros_touch before update on support_desk.macros for each row execute function util.touch_updated_at();
