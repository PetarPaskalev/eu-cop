import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { StatementCreate, StatementPatch, StatementStatus, assertTransition } from "../domain/statement.js";
import { statementRepo } from "../repo/statement.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "statements",
  resource: "statements",
  repo: statementRepo,
  create: StatementCreate,
  patch: StatementPatch,
  filters: z.object({
    account_id: z.string().uuid().optional(),
    status: z.enum(["pending", "generated", "delivered", "failed"]).optional(),
  }),
  events: { created: "statements.statement.created", updated: "statements.statement.updated" },
  beforeCreate: async (input) => {
    // QL-3034: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.opening_cents === "number" && Math.abs(input.opening_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "opening_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: StatementStatus, assert: assertTransition, event: "statements.statement.status_changed" },
  deletable: true,
});
