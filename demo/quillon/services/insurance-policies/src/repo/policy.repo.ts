import { createRepository, sql } from "@quillon/db";
import type { Policy, PolicyCreate, PolicyPatch } from "../domain/policy.js";

/** `insurance_policies.policies` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const policyRepo = createRepository<Policy, PolicyCreate, PolicyPatch>({
  table: "insurance_policies.policies",
  columns: ["id", "holder_profile_id", "product", "policy_number", "starts_on", "ends_on", "premium_cents", "currency", "status", "created_at", "updated_at"],
  filters: ["holder_profile_id", "product", "status"],
  json: [],
  immutable: ["holder_profile_id", "policy_number", "currency"],
  statusColumn: "status",
}).extend((r) => ({
  /** Rows whose ends_on falls on or before `cutoff`; used by the scheduler job of this service. */
  listDue(cutoff: string, limit = 500) {
    return r.tx.many<Policy>(sql`
      select ${r.columns} from insurance_policies.policies
      where ends_on is not null and ends_on <= ${cutoff} and status in ('quoted', 'active') and deleted_at is null
      order by ends_on asc
      limit ${limit}`);
  },
  /** Everything owned by one holder_profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Policy>(sql`
      select ${r.columns} from insurance_policies.policies
      where holder_profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
