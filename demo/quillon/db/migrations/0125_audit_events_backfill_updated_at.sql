-- 0125_audit_events_backfill_updated_at.sql
-- Author: r.visser · 2026-10-02
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-3149: rows imported from the 2025 migration had updated_at = epoch.
update audit_log.audit_events
   set updated_at = created_at
 where updated_at < '2020-01-01';
