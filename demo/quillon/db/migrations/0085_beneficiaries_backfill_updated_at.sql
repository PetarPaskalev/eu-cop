-- 0085_beneficiaries_backfill_updated_at.sql
-- Author: r.visser · 2026-08-14
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-9821: rows imported from the 2025 migration had updated_at = epoch.
update payments.beneficiaries
   set updated_at = created_at
 where updated_at < '2020-01-01';
