-- 0105_indices_backfill_updated_at.sql
-- Author: d.de-vries · 2026-09-22
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-1131: rows imported from the 2025 migration had updated_at = epoch.
update search.indices
   set updated_at = created_at
 where updated_at < '2020-01-01';
