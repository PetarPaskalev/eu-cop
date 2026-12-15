-- 0158_sla_policies_comment_columns.sql
-- Author: d.de-vries · 2026-10-11
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column support_desk.sla_policies.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column support_desk.sla_policies.deleted_at is 'Soft delete tombstone (ADR-0023).';
