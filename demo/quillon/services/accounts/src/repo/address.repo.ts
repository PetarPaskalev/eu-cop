import { createRepository, sql } from "@quillon/db";
import type { Address, AddressCreate, AddressPatch } from "../domain/address.js";

/** `accounts.addresses` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const addressRepo = createRepository<Address, AddressCreate, AddressPatch>({
  table: "accounts.addresses",
  columns: ["id", "profile_id", "line1", "line2", "postal_code", "city", "country", "kind", "verified_at", "status", "created_at", "updated_at"],
  filters: ["profile_id", "kind", "status"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Address>(sql`
      select ${r.columns} from accounts.addresses
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
