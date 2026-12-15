-- 0079_interest_accruals_backfill_updated_at.sql
-- Author: m.wagner · 2026-11-20
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-2665: rows imported from the 2025 migration had updated_at = epoch.
update savings.interest_accruals
   set updated_at = created_at
 where updated_at < '2020-01-01';
