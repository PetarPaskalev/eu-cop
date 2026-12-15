import { createRepository, sql } from "@quillon/db";
import type { UsageRecord, UsageRecordCreate, UsageRecordPatch } from "../domain/usage-record.js";

/** `partner_gateway.usage_records` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const usageRecordRepo = createRepository<UsageRecord, UsageRecordCreate, UsageRecordPatch>({
  table: "partner_gateway.usage_records",
  columns: ["id", "tenant_id", "period", "api_calls", "active_end_users", "status", "created_at", "updated_at"],
  filters: ["tenant_id", "status"],
  json: [],
  immutable: ["tenant_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one tenant_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<UsageRecord>(sql`
      select ${r.columns} from partner_gateway.usage_records
      where tenant_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
