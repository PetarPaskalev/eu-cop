-- 0062_create_search_indices.sql
-- Author: r.visser · 2025-03-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table search.indices (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  alias varchar(80) not null,
  shard_count integer not null,
  replica_count integer not null,
  status text not null check (status in ('building', 'live', 'retired')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index indices_idem_uq on search.indices (idempotency_key) where idempotency_key is not null;
create index indices_created_idx on search.indices (created_at desc, id desc) where deleted_at is null;
create index indices_status_idx on search.indices (status) where deleted_at is null;
create trigger indices_touch before update on search.indices for each row execute function util.touch_updated_at();
