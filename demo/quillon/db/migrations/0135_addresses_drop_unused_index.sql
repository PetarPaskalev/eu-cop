-- 0135_addresses_drop_unused_index.sql
-- Author: s.bakker · 2026-05-20
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-2930).
drop index concurrently if exists accounts.addresses_status_idx_old;
