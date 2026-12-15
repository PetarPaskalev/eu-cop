import { createRepository, sql } from "@quillon/db";
import type { Redemption, RedemptionCreate, RedemptionPatch } from "../domain/redemption.js";

/** `rewards.redemptions` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const redemptionRepo = createRepository<Redemption, RedemptionCreate, RedemptionPatch>({
  table: "rewards.redemptions",
  columns: ["id", "profile_id", "rule_id", "transaction_id", "amount_cents", "credited_at", "status", "created_at", "updated_at"],
  filters: ["profile_id", "rule_id", "status"],
  json: [],
  immutable: ["profile_id", "rule_id", "transaction_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Redemption>(sql`
      select ${r.columns} from rewards.redemptions
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
