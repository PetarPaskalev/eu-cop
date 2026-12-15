import { createRepository, sql } from "@quillon/db";
import type { Connection, ConnectionCreate, ConnectionPatch } from "../domain/connection.js";

/** `open_banking.connections` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const connectionRepo = createRepository<Connection, ConnectionCreate, ConnectionPatch>({
  table: "open_banking.connections",
  columns: ["id", "profile_id", "institution_id", "external_ref", "last_synced_at", "status", "created_at", "updated_at"],
  filters: ["profile_id", "institution_id", "status"],
  json: [],
  immutable: ["profile_id", "institution_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Connection>(sql`
      select ${r.columns} from open_banking.connections
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
