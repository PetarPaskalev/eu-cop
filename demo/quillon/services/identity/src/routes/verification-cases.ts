import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { VerificationCaseCreate, VerificationCasePatch, VerificationCaseStatus, assertTransition } from "../domain/verification-case.js";
import { verificationCaseRepo } from "../repo/verification-case.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
export default crudRoutes({
  service: "identity",
  resource: "verification-cases",
  repo: verificationCaseRepo,
  create: VerificationCaseCreate,
  patch: VerificationCasePatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    level: z.enum(["basic", "enhanced"]).optional(),
    status: z.enum(["open", "awaiting_customer", "in_review", "passed", "failed", "expired"]).optional(),
  }),
  events: { created: "identity.verification_case.created", updated: "identity.verification_case.updated" },
  transitions: { schema: VerificationCaseStatus, assert: assertTransition, event: "identity.verification_case.status_changed" },
  deletable: false,
});
