-- 0110_policies_premium_cents_non_negative.sql
-- Author: k.neumann · 2026-01-03
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table insurance_policies.policies
  add constraint policies_premium_cents_non_negative check (premium_cents >= 0) not valid;
alter table insurance_policies.policies validate constraint policies_premium_cents_non_negative;
