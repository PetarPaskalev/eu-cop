import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { TransferCreate, TransferPatch, TransferStatus, assertTransition } from "../domain/transfer.js";
import { transferRepo } from "../repo/transfer.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "payments",
  resource: "transfers",
  repo: transferRepo,
  create: TransferCreate,
  patch: TransferPatch,
  filters: z.object({
    source_account_id: z.string().uuid().optional(),
    beneficiary_id: z.string().uuid().optional(),
    scheme: z.enum(["sepa_ct", "sepa_inst", "internal"]).optional(),
    status: z.enum(["created", "screening", "submitted", "executed", "returned", "failed"]).optional(),
  }),
  events: { created: "payments.transfer.created", updated: "payments.transfer.updated" },
  beforeCreate: async (input) => {
    // QL-8837: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.amount_cents === "number" && Math.abs(input.amount_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "amount_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: TransferStatus, assert: assertTransition, event: "payments.transfer.status_changed" },
  deletable: false,
});
