-- 0138_plans_comment_columns.sql
-- Author: l.hoffmann · 2026-09-03
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column lending_core.plans.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column lending_core.plans.deleted_at is 'Soft delete tombstone (ADR-0023).';
