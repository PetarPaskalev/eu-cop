import { createRepository, sql } from "@quillon/db";
import type { Beneficiary, BeneficiaryCreate, BeneficiaryPatch } from "../domain/beneficiary.js";

/** `payments.beneficiaries` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const beneficiaryRepo = createRepository<Beneficiary, BeneficiaryCreate, BeneficiaryPatch>({
  table: "payments.beneficiaries",
  columns: ["id", "profile_id", "name", "iban", "bic", "nickname", "name_check", "status", "created_at", "updated_at"],
  filters: ["profile_id", "name_check", "status"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Beneficiary>(sql`
      select ${r.columns} from payments.beneficiaries
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
