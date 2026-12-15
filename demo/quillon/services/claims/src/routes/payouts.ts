import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { PayoutCreate, PayoutPatch, PayoutStatus, assertTransition } from "../domain/payout.js";
import { payoutRepo } from "../repo/payout.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "claims",
  resource: "payouts",
  repo: payoutRepo,
  create: PayoutCreate,
  patch: PayoutPatch,
  filters: z.object({
    claim_id: z.string().uuid().optional(),
    status: z.enum(["scheduled", "sent", "returned", "failed"]).optional(),
  }),
  events: { created: "claims.payout.created", updated: "claims.payout.updated" },
  beforeCreate: async (input) => {
    // QL-5685: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.amount_cents === "number" && Math.abs(input.amount_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "amount_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: PayoutStatus, assert: assertTransition, event: "claims.payout.status_changed" },
  deletable: true,
});
