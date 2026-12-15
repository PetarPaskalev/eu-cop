-- 0076_create_memory_embedding_models.sql
-- Author: r.visser · 2026-07-09
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table memory.embedding_models (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  dimensions integer not null,
  distance text not null check (distance in ('cosine', 'dot', 'l2')),
  status text not null check (status in ('candidate', 'active', 'deprecated')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index embedding_models_idem_uq on memory.embedding_models (idempotency_key) where idempotency_key is not null;
create index embedding_models_created_idx on memory.embedding_models (created_at desc, id desc) where deleted_at is null;
create index embedding_models_status_idx on memory.embedding_models (status) where deleted_at is null;
create trigger embedding_models_touch before update on memory.embedding_models for each row execute function util.touch_updated_at();
