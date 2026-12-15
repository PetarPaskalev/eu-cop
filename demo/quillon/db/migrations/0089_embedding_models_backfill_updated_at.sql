-- 0089_embedding_models_backfill_updated_at.sql
-- Author: r.visser · 2026-06-10
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-8392: rows imported from the 2025 migration had updated_at = epoch.
update memory.embedding_models
   set updated_at = created_at
 where updated_at < '2020-01-01';
