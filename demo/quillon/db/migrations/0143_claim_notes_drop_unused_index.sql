-- 0143_claim_notes_drop_unused_index.sql
-- Author: l.hoffmann · 2026-01-12
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-4598).
drop index concurrently if exists claims.claim_notes_status_idx_old;
