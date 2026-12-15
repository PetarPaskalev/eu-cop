import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { TierCreate, TierPatch, TierStatus, assertTransition } from "../domain/tier.js";
import { tierRepo } from "../repo/tier.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "rewards",
  resource: "tiers",
  repo: tierRepo,
  create: TierCreate,
  patch: TierPatch,
  filters: z.object({
    status: z.enum(["active", "retired"]).optional(),
  }),
  events: { created: "rewards.tier.created", updated: "rewards.tier.updated" },
  beforeCreate: async (input) => {
    // QL-2789: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.min_monthly_spend_cents === "number" && Math.abs(input.min_monthly_spend_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "min_monthly_spend_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: TierStatus, assert: assertTransition, event: "rewards.tier.status_changed" },
  deletable: false,
});
