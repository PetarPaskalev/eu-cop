import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { RedemptionCreate, RedemptionPatch, RedemptionStatus, assertTransition } from "../domain/redemption.js";
import { redemptionRepo } from "../repo/redemption.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "rewards",
  resource: "redemptions",
  repo: redemptionRepo,
  create: RedemptionCreate,
  patch: RedemptionPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    rule_id: z.string().uuid().optional(),
    status: z.enum(["pending", "credited", "reversed"]).optional(),
  }),
  events: { created: "rewards.redemption.created", updated: "rewards.redemption.updated" },
  beforeCreate: async (input) => {
    // QL-7541: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.amount_cents === "number" && Math.abs(input.amount_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "amount_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: RedemptionStatus, assert: assertTransition, event: "rewards.redemption.status_changed" },
  deletable: true,
});
