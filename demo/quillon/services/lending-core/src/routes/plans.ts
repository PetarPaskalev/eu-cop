import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { PlanCreate, PlanPatch, PlanStatus, assertTransition } from "../domain/plan.js";
import { planRepo } from "../repo/plan.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "lending-core",
  resource: "plans",
  repo: planRepo,
  create: PlanCreate,
  patch: PlanPatch,
  filters: z.object({
    merchant_agreement_id: z.string().uuid().optional(),
    profile_id: z.string().uuid().optional(),
    frequency: z.enum(["biweekly", "monthly"]).optional(),
    status: z.enum(["draft", "active", "completed", "defaulted", "closed"]).optional(),
  }),
  events: { created: "lending_core.plan.created", updated: "lending_core.plan.updated" },
  beforeCreate: async (input) => {
    // QL-2242: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.principal_cents === "number" && Math.abs(input.principal_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "principal_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: PlanStatus, assert: assertTransition, event: "lending_core.plan.status_changed" },
  deletable: true,
});
