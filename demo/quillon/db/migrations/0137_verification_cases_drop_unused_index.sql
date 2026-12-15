-- 0137_verification_cases_drop_unused_index.sql
-- Author: l.hoffmann · 2026-04-18
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-2715).
drop index concurrently if exists identity.verification_cases_status_idx_old;
