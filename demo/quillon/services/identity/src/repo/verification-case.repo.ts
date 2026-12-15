import { createRepository, sql } from "@quillon/db";
import type { VerificationCase, VerificationCaseCreate, VerificationCasePatch } from "../domain/verification-case.js";

/** `identity.verification_cases` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const verificationCaseRepo = createRepository<VerificationCase, VerificationCaseCreate, VerificationCasePatch>({
  table: "identity.verification_cases",
  columns: ["id", "profile_id", "level", "opened_at", "closed_at", "reviewer_id", "status", "created_at", "updated_at"],
  filters: ["profile_id", "level", "status"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<VerificationCase>(sql`
      select ${r.columns} from identity.verification_cases
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
