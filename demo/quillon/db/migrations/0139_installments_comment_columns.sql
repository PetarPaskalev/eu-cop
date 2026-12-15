-- 0139_installments_comment_columns.sql
-- Author: s.bakker · 2026-03-16
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column lending_core.installments.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column lending_core.installments.deleted_at is 'Soft delete tombstone (ADR-0023).';
