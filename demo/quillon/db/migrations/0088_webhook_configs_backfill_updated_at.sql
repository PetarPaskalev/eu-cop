-- 0088_webhook_configs_backfill_updated_at.sql
-- Author: s.bakker · 2026-01-25
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-4619: rows imported from the 2025 migration had updated_at = epoch.
update partner_gateway.webhook_configs
   set updated_at = created_at
 where updated_at < '2020-01-01';
