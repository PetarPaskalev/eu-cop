-- 0145_payment_methods_drop_unused_index.sql
-- Author: m.wagner · 2026-11-10
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- pg_stat_user_indexes shows the index unused for 90 days (QL-2782).
drop index concurrently if exists billing.payment_methods_status_idx_old;
