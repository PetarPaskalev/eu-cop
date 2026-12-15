import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { StatementExportCreate, StatementExportPatch, StatementExportStatus, assertTransition } from "../domain/statement-export.js";
import { statementExportRepo } from "../repo/statement-export.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "statements",
  resource: "statement-exports",
  repo: statementExportRepo,
  create: StatementExportCreate,
  patch: StatementExportPatch,
  filters: z.object({
    statement_id: z.string().uuid().optional(),
    format: z.enum(["pdf", "csv", "camt053", "mt940"]).optional(),
    status: z.enum(["queued", "ready", "expired", "failed"]).optional(),
  }),
  events: { created: "statements.statement_export.created", updated: "statements.statement_export.updated" },
  transitions: { schema: StatementExportStatus, assert: assertTransition, event: "statements.statement_export.status_changed" },
  deletable: true,
});
