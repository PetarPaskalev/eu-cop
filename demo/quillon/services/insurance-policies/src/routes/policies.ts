import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { PolicyCreate, PolicyPatch, PolicyStatus, assertTransition } from "../domain/policy.js";
import { policyRepo } from "../repo/policy.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "insurance-policies",
  resource: "policies",
  repo: policyRepo,
  create: PolicyCreate,
  patch: PolicyPatch,
  filters: z.object({
    holder_profile_id: z.string().uuid().optional(),
    product: z.enum(["travel", "device", "health_topup", "liability"]).optional(),
    status: z.enum(["quoted", "active", "lapsed", "ended"]).optional(),
  }),
  events: { created: "insurance_policies.policy.created", updated: "insurance_policies.policy.updated" },
  beforeCreate: async (input) => {
    // QL-1854: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.premium_cents === "number" && Math.abs(input.premium_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "premium_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: PolicyStatus, assert: assertTransition, event: "insurance_policies.policy.status_changed" },
  deletable: false,
});
