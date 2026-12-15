-- 0140_claims_autovacuum_tuning.sql
-- Author: j.krause · 2026-08-01
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-9604: hot table, vacuum more often.
alter table claims.claims set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.01);
