-- 0127_payouts_amount_cents_non_negative.sql
-- Author: d.de-vries · 2026-09-28
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table claims.payouts
  add constraint payouts_amount_cents_non_negative check (amount_cents >= 0) not valid;
alter table claims.payouts validate constraint payouts_amount_cents_non_negative;
