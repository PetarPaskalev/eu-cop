import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { DisputeCreate, DisputePatch, DisputeStatus, assertTransition } from "../domain/dispute.js";
import { disputeRepo } from "../repo/dispute.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "disputes",
  resource: "disputes",
  repo: disputeRepo,
  create: DisputeCreate,
  patch: DisputePatch,
  filters: z.object({
    transaction_id: z.string().uuid().optional(),
    profile_id: z.string().uuid().optional(),
    reason: z.enum(["not_received", "not_as_described", "duplicate", "unrecognised"]).optional(),
    status: z.enum(["open", "evidence_required", "submitted", "won", "lost", "closed"]).optional(),
  }),
  events: { created: "disputes.dispute.created", updated: "disputes.dispute.updated" },
  beforeCreate: async (input) => {
    // QL-8912: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.amount_cents === "number" && Math.abs(input.amount_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "amount_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: DisputeStatus, assert: assertTransition, event: "disputes.dispute.status_changed" },
  deletable: true,
});
