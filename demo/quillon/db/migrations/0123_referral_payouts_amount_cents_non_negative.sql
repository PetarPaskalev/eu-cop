-- 0123_referral_payouts_amount_cents_non_negative.sql
-- Author: j.krause · 2026-11-04
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table referrals.referral_payouts
  add constraint referral_payouts_amount_cents_non_negative check (amount_cents >= 0) not valid;
alter table referrals.referral_payouts validate constraint referral_payouts_amount_cents_non_negative;
