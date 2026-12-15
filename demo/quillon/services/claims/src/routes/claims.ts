import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { ClaimCreate, ClaimPatch, ClaimStatus, assertTransition } from "../domain/claim.js";
import { claimRepo } from "../repo/claim.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
export default crudRoutes({
  service: "claims",
  resource: "claims",
  repo: claimRepo,
  create: ClaimCreate,
  patch: ClaimPatch,
  filters: z.object({
    policy_id: z.string().uuid().optional(),
    claimant_profile_id: z.string().uuid().optional(),
    channel: z.enum(["app", "email", "post"]).optional(),
    status: z.enum(["submitted", "in_review", "info_requested", "settled", "closed"]).optional(),
  }),
  events: { created: "claims.claim.created", updated: "claims.claim.updated" },
  beforeCreate: async (input) => {
    // QL-9175: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.amount_cents === "number" && Math.abs(input.amount_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "amount_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: ClaimStatus, assert: assertTransition, event: "claims.claim.status_changed" },
  deletable: true,
});
