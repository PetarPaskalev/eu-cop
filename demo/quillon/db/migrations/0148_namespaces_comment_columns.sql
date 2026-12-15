-- 0148_namespaces_comment_columns.sql
-- Author: j.krause · 2026-04-21
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column memory.namespaces.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column memory.namespaces.deleted_at is 'Soft delete tombstone (ADR-0023).';
