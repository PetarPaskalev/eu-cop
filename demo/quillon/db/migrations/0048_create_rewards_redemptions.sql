-- 0048_create_rewards_redemptions.sql
-- Author: k.neumann · 2025-01-25
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table rewards.redemptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  rule_id uuid not null,
  transaction_id uuid not null,
  amount_cents bigint not null,
  credited_at timestamptz,
  status text not null check (status in ('pending', 'credited', 'reversed')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index redemptions_idem_uq on rewards.redemptions (idempotency_key) where idempotency_key is not null;
create index redemptions_created_idx on rewards.redemptions (created_at desc, id desc) where deleted_at is null;
create index redemptions_profile_id_idx on rewards.redemptions (profile_id) where deleted_at is null;
create index redemptions_rule_id_idx on rewards.redemptions (rule_id) where deleted_at is null;
create index redemptions_status_idx on rewards.redemptions (status) where deleted_at is null;
create trigger redemptions_touch before update on rewards.redemptions for each row execute function util.touch_updated_at();
