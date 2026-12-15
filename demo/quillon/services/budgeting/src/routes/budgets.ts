import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { BudgetCreate, BudgetPatch, BudgetStatus, assertTransition } from "../domain/budget.js";
import { budgetRepo } from "../repo/budget.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
export default crudRoutes({
  service: "budgeting",
  resource: "budgets",
  repo: budgetRepo,
  create: BudgetCreate,
  patch: BudgetPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    status: z.enum(["draft", "active", "closed"]).optional(),
  }),
  events: { created: "budgeting.budget.created", updated: "budgeting.budget.updated" },
  beforeCreate: async (input) => {
    // QL-1091: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.total_cents === "number" && Math.abs(input.total_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "total_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: BudgetStatus, assert: assertTransition, event: "budgeting.budget.status_changed" },
  deletable: true,
});
