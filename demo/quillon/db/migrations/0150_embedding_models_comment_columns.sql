-- 0150_embedding_models_comment_columns.sql
-- Author: s.bakker · 2026-03-19
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column memory.embedding_models.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column memory.embedding_models.deleted_at is 'Soft delete tombstone (ADR-0023).';
