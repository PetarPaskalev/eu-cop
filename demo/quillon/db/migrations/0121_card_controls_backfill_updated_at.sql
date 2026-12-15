-- 0121_card_controls_backfill_updated_at.sql
-- Author: l.hoffmann · 2026-01-06
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-9012: rows imported from the 2025 migration had updated_at = epoch.
update cards.card_controls
   set updated_at = created_at
 where updated_at < '2020-01-01';
