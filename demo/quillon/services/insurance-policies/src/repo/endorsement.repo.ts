import { createRepository } from "@quillon/db";
import type { Endorsement, EndorsementCreate, EndorsementPatch } from "../domain/endorsement.js";

/** `insurance_policies.endorsements` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const endorsementRepo = createRepository<Endorsement, EndorsementCreate, EndorsementPatch>({
  table: "insurance_policies.endorsements",
  columns: ["id", "policy_id", "effective_on", "change_type", "status", "created_at", "updated_at"],
  filters: ["policy_id", "change_type", "status"],
  json: [],
  immutable: ["policy_id"],
  statusColumn: "status",
});
