import { createRepository, sql } from "@quillon/db";
import type { Dispute, DisputeCreate, DisputePatch } from "../domain/dispute.js";

/** `disputes.disputes` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const disputeRepo = createRepository<Dispute, DisputeCreate, DisputePatch>({
  table: "disputes.disputes",
  columns: ["id", "transaction_id", "profile_id", "reason", "amount_cents", "currency", "opened_at", "status", "created_at", "updated_at"],
  filters: ["transaction_id", "profile_id", "reason", "status"],
  json: [],
  immutable: ["transaction_id", "profile_id", "currency"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Dispute>(sql`
      select ${r.columns} from disputes.disputes
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
