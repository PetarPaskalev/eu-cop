-- 0092_templates_add_tags.sql
-- Author: d.de-vries · 2026-10-21
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

alter table engage.templates add column if not exists tags text[] not null default '{}';
create index if not exists templates_tags_gin on engage.templates using gin (tags);
