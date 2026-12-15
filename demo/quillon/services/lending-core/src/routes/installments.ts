import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { InstallmentCreate, InstallmentPatch, InstallmentStatus, assertTransition } from "../domain/installment.js";
import { installmentRepo } from "../repo/installment.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
export default crudRoutes({
  service: "lending-core",
  resource: "installments",
  repo: installmentRepo,
  create: InstallmentCreate,
  patch: InstallmentPatch,
  filters: z.object({
    plan_id: z.string().uuid().optional(),
    status: z.enum(["scheduled", "due", "paid", "late", "waived"]).optional(),
  }),
  events: { created: "lending_core.installment.created", updated: "lending_core.installment.updated" },
  beforeCreate: async (input) => {
    // QL-2158: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.amount_cents === "number" && Math.abs(input.amount_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "amount_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: InstallmentStatus, assert: assertTransition, event: "lending_core.installment.status_changed" },
  deletable: false,
});
