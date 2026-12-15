-- 0136_notification_settings_comment_columns.sql
-- Author: l.hoffmann · 2026-10-05
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

comment on column accounts.notification_settings.idempotency_key is 'Idempotency-Key header of the creating request (ADR-0009).';
comment on column accounts.notification_settings.deleted_at is 'Soft delete tombstone (ADR-0023).';
