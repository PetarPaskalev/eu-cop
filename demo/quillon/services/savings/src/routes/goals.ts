import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { GoalCreate, GoalPatch, GoalStatus, assertTransition } from "../domain/goal.js";
import { goalRepo } from "../repo/goal.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "savings",
  resource: "goals",
  repo: goalRepo,
  create: GoalCreate,
  patch: GoalPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    status: z.enum(["active", "reached", "archived"]).optional(),
  }),
  events: { created: "savings.goal.created", updated: "savings.goal.updated" },
  beforeCreate: async (input) => {
    // QL-6601: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.target_cents === "number" && Math.abs(input.target_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "target_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: GoalStatus, assert: assertTransition, event: "savings.goal.status_changed" },
  deletable: false,
});
