-- 0097_api_clients_backfill_updated_at.sql
-- Author: r.visser · 2026-02-02
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-7251: rows imported from the 2025 migration had updated_at = epoch.
update partner_gateway.api_clients
   set updated_at = created_at
 where updated_at < '2020-01-01';
