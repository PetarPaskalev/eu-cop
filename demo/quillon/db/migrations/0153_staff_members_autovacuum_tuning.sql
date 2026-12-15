-- 0153_staff_members_autovacuum_tuning.sql
-- Author: m.wagner · 2026-07-02
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-3574: hot table, vacuum more often.
alter table workforce.staff_members set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.01);
