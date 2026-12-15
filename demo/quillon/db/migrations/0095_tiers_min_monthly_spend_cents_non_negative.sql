-- 0095_tiers_min_monthly_spend_cents_non_negative.sql
-- Author: k.neumann · 2026-03-04
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table rewards.tiers
  add constraint tiers_min_monthly_spend_cents_non_negative check (min_monthly_spend_cents >= 0) not valid;
alter table rewards.tiers validate constraint tiers_min_monthly_spend_cents_non_negative;
