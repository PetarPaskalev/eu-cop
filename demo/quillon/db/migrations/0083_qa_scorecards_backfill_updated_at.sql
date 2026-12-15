-- 0083_qa_scorecards_backfill_updated_at.sql
-- Author: k.neumann · 2026-09-16
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-1412: rows imported from the 2025 migration had updated_at = epoch.
update workforce.qa_scorecards
   set updated_at = created_at
 where updated_at < '2020-01-01';
