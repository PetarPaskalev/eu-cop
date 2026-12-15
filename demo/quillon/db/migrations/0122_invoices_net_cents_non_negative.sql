-- 0122_invoices_net_cents_non_negative.sql
-- Author: l.hoffmann · 2026-06-19
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table billing.invoices
  add constraint invoices_net_cents_non_negative check (net_cents >= 0) not valid;
alter table billing.invoices validate constraint invoices_net_cents_non_negative;
