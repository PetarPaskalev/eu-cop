import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { ChargebackCreate, ChargebackPatch, ChargebackStatus, assertTransition } from "../domain/chargeback.js";
import { chargebackRepo } from "../repo/chargeback.repo.js";

// Keep field names aligned with openapi/disputes.yaml — the contract tests diff both.
export default crudRoutes({
  service: "disputes",
  resource: "chargebacks",
  repo: chargebackRepo,
  create: ChargebackCreate,
  patch: ChargebackPatch,
  filters: z.object({
    dispute_id: z.string().uuid().optional(),
    stage: z.enum(["first_chargeback", "representment", "pre_arbitration", "arbitration"]).optional(),
    status: z.enum(["pending", "accepted", "rejected"]).optional(),
  }),
  events: { created: "disputes.chargeback.created", updated: "disputes.chargeback.updated" },
  transitions: { schema: ChargebackStatus, assert: assertTransition, event: "disputes.chargeback.status_changed" },
  deletable: false,
});
