-- 0116_documents_backfill_updated_at.sql
-- Author: s.bakker · 2026-09-25
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- QL-8310: rows imported from the 2025 migration had updated_at = epoch.
update documents.documents
   set updated_at = created_at
 where updated_at < '2020-01-01';
