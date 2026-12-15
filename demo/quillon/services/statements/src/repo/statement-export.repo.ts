import { createRepository } from "@quillon/db";
import type { StatementExport, StatementExportCreate, StatementExportPatch } from "../domain/statement-export.js";

/** `statements.statement_exports` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const statementExportRepo = createRepository<StatementExport, StatementExportCreate, StatementExportPatch>({
  table: "statements.statement_exports",
  columns: ["id", "statement_id", "format", "requested_at", "status", "created_at", "updated_at"],
  filters: ["statement_id", "format", "status"],
  json: [],
  immutable: ["statement_id"],
  statusColumn: "status",
});
