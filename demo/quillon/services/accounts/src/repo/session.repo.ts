import { createRepository, sql } from "@quillon/db";
import type { Session, SessionCreate, SessionPatch } from "../domain/session.js";

/** `accounts.sessions` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const sessionRepo = createRepository<Session, SessionCreate, SessionPatch>({
  table: "accounts.sessions",
  columns: ["id", "device_id", "profile_id", "auth_method", "expires_at", "revoked_at", "status", "created_at", "updated_at"],
  filters: ["device_id", "profile_id", "auth_method", "status"],
  json: [],
  immutable: ["device_id", "profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Rows whose expires_at falls on or before `cutoff`; used by the scheduler job of this service. */
  listDue(cutoff: string, limit = 500) {
    return r.tx.many<Session>(sql`
      select ${r.columns} from accounts.sessions
      where expires_at is not null and expires_at <= ${cutoff} and status in ('active', 'expired') and deleted_at is null
      order by expires_at asc
      limit ${limit}`);
  },
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Session>(sql`
      select ${r.columns} from accounts.sessions
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
