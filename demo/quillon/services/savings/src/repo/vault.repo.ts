import { createRepository, sql } from "@quillon/db";
import type { Vault, VaultCreate, VaultPatch } from "../domain/vault.js";

/** `savings.vaults` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const vaultRepo = createRepository<Vault, VaultCreate, VaultPatch>({
  table: "savings.vaults",
  columns: ["id", "profile_id", "iban", "interest_bps", "opened_on", "status", "created_at", "updated_at"],
  filters: ["profile_id", "status"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Vault>(sql`
      select ${r.columns} from savings.vaults
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
