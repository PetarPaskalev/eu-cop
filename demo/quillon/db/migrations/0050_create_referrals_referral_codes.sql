-- 0050_create_referrals_referral_codes.sql
-- Author: l.hoffmann · 2025-03-19
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table referrals.referral_codes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  code varchar(12) not null,
  max_uses integer not null,
  uses integer not null,
  expires_on date,
  status text not null check (status in ('active', 'exhausted', 'expired')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index referral_codes_idem_uq on referrals.referral_codes (idempotency_key) where idempotency_key is not null;
create index referral_codes_created_idx on referrals.referral_codes (created_at desc, id desc) where deleted_at is null;
create index referral_codes_profile_id_idx on referrals.referral_codes (profile_id) where deleted_at is null;
create index referral_codes_status_idx on referrals.referral_codes (status) where deleted_at is null;
create trigger referral_codes_touch before update on referrals.referral_codes for each row execute function util.touch_updated_at();
