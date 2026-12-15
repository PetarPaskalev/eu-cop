-- 0131_profiles_comment_columns.sql
-- Author: k.neumann · 2026-07-24
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column accounts.profiles.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column accounts.profiles.deleted_at is 'Soft delete tombstone (ADR-0023).';
