-- 0119_addresses_backfill_updated_at.sql
-- Author: k.neumann · 2026-02-08
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-5576: rows imported from the 2025 migration had updated_at = epoch.
update accounts.addresses
   set updated_at = created_at
 where updated_at < '2020-01-01';
