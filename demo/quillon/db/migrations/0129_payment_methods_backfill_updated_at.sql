-- 0129_payment_methods_backfill_updated_at.sql
-- Author: m.wagner · 2026-08-26
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-7358: rows imported from the 2025 migration had updated_at = epoch.
update billing.payment_methods
   set updated_at = created_at
 where updated_at < '2020-01-01';
