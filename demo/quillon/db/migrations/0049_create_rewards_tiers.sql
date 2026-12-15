-- 0049_create_rewards_tiers.sql
-- Author: r.visser · 2025-08-08
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table rewards.tiers (
  id uuid primary key default gen_random_uuid(),
  key varchar(40) not null,
  min_monthly_spend_cents bigint not null,
  rate_multiplier_bps integer not null,
  status text not null check (status in ('active', 'retired')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index tiers_idem_uq on rewards.tiers (idempotency_key) where idempotency_key is not null;
create index tiers_created_idx on rewards.tiers (created_at desc, id desc) where deleted_at is null;
create index tiers_status_idx on rewards.tiers (status) where deleted_at is null;
create trigger tiers_touch before update on rewards.tiers for each row execute function util.touch_updated_at();
