-- 0132_devices_autovacuum_tuning.sql
-- Author: m.wagner · 2026-01-09
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-9137: hot table, vacuum more often.
alter table accounts.devices set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.01);
