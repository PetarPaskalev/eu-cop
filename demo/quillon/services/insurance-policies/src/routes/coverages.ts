import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { CoverageCreate, CoveragePatch, CoverageStatus, assertTransition } from "../domain/coverage.js";
import { coverageRepo } from "../repo/coverage.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "insurance-policies",
  resource: "coverages",
  repo: coverageRepo,
  create: CoverageCreate,
  patch: CoveragePatch,
  filters: z.object({
    policy_id: z.string().uuid().optional(),
    status: z.enum(["active", "removed"]).optional(),
  }),
  events: { created: "insurance_policies.coverage.created", updated: "insurance_policies.coverage.updated" },
  beforeCreate: async (input) => {
    // QL-1368: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.sum_insured_cents === "number" && Math.abs(input.sum_insured_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "sum_insured_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: CoverageStatus, assert: assertTransition, event: "insurance_policies.coverage.status_changed" },
  deletable: false,
});
