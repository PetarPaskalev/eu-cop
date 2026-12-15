-- 0141_payouts_drop_unused_index.sql
-- Author: l.hoffmann · 2026-02-14
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-6373).
drop index concurrently if exists claims.payouts_status_idx_old;
