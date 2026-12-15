-- 0027_create_savings_goals.sql
-- Author: m.wagner · 2025-10-18
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table savings.goals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  name varchar(80) not null,
  target_cents bigint not null,
  saved_cents bigint not null,
  currency char(3) not null,
  target_date date,
  status text not null check (status in ('active', 'reached', 'archived')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index goals_idem_uq on savings.goals (idempotency_key) where idempotency_key is not null;
create index goals_created_idx on savings.goals (created_at desc, id desc) where deleted_at is null;
create index goals_profile_id_idx on savings.goals (profile_id) where deleted_at is null;
create index goals_status_idx on savings.goals (status) where deleted_at is null;
create trigger goals_touch before update on savings.goals for each row execute function util.touch_updated_at();
