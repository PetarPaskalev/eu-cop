-- 0080_balances_backfill_updated_at.sql
-- Author: m.wagner · 2026-05-05
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-3690: rows imported from the 2025 migration had updated_at = epoch.
update ledger.balances
   set updated_at = created_at
 where updated_at < '2020-01-01';
