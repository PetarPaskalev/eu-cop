-- 0075_create_memory_namespaces.sql
-- Author: k.neumann · 2026-02-24
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table memory.namespaces (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  owner_team varchar(60) not null,
  max_items integer not null,
  status text not null check (status in ('active', 'frozen', 'deleted')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index namespaces_idem_uq on memory.namespaces (idempotency_key) where idempotency_key is not null;
create index namespaces_created_idx on memory.namespaces (created_at desc, id desc) where deleted_at is null;
create index namespaces_status_idx on memory.namespaces (status) where deleted_at is null;
create trigger namespaces_touch before update on memory.namespaces for each row execute function util.touch_updated_at();
