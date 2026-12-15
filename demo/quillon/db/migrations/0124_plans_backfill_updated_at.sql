-- 0124_plans_backfill_updated_at.sql
-- Author: l.hoffmann · 2026-05-17
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-1794: rows imported from the 2025 migration had updated_at = epoch.
update lending_core.plans
   set updated_at = created_at
 where updated_at < '2020-01-01';
