import { createRepository } from "@quillon/db";
import type { Coverage, CoverageCreate, CoveragePatch } from "../domain/coverage.js";

/** `insurance_policies.coverages` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const coverageRepo = createRepository<Coverage, CoverageCreate, CoveragePatch>({
  table: "insurance_policies.coverages",
  columns: ["id", "policy_id", "code", "sum_insured_cents", "deductible_cents", "status", "created_at", "updated_at"],
  filters: ["policy_id", "status"],
  json: [],
  immutable: ["policy_id", "code"],
  statusColumn: "status",
});
