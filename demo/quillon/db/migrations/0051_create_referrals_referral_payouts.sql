-- 0051_create_referrals_referral_payouts.sql
-- Author: s.bakker · 2025-10-02
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table referrals.referral_payouts (
  id uuid primary key default gen_random_uuid(),
  referral_code_id uuid not null,
  referee_profile_id uuid not null,
  amount_cents bigint not null,
  paid_at timestamptz,
  status text not null check (status in ('pending', 'paid', 'clawed_back')),
  idempotency_key varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index referral_payouts_idem_uq on referrals.referral_payouts (idempotency_key) where idempotency_key is not null;
create index referral_payouts_created_idx on referrals.referral_payouts (created_at desc, id desc) where deleted_at is null;
create index referral_payouts_referral_code_id_idx on referrals.referral_payouts (referral_code_id) where deleted_at is null;
create index referral_payouts_referee_profile_id_idx on referrals.referral_payouts (referee_profile_id) where deleted_at is null;
create index referral_payouts_status_idx on referrals.referral_payouts (status) where deleted_at is null;
create trigger referral_payouts_touch before update on referrals.referral_payouts for each row execute function util.touch_updated_at();
