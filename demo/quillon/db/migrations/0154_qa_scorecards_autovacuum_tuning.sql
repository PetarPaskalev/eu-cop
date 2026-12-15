-- 0154_qa_scorecards_autovacuum_tuning.sql
-- Author: s.bakker · 2026-01-15
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-6186: hot table, vacuum more often.
alter table workforce.qa_scorecards set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.01);
