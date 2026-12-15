import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { BeneficiaryCreate, BeneficiaryPatch, BeneficiaryStatus, assertTransition } from "../domain/beneficiary.js";
import { beneficiaryRepo } from "../repo/beneficiary.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "payments",
  resource: "beneficiaries",
  repo: beneficiaryRepo,
  create: BeneficiaryCreate,
  patch: BeneficiaryPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    name_check: z.enum(["match", "close_match", "no_match", "unavailable"]).optional(),
    status: z.enum(["active", "blocked", "deleted"]).optional(),
  }),
  events: { created: "payments.beneficiary.created", updated: "payments.beneficiary.updated" },
  transitions: { schema: BeneficiaryStatus, assert: assertTransition, event: "payments.beneficiary.status_changed" },
  deletable: false,
});
