import { createRepository, sql } from "@quillon/db";
import type { ApiClient, ApiClientCreate, ApiClientPatch } from "../domain/api-client.js";

/** `partner_gateway.api_clients` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const apiClientRepo = createRepository<ApiClient, ApiClientCreate, ApiClientPatch>({
  table: "partner_gateway.api_clients",
  columns: ["id", "tenant_id", "client_name", "scopes", "rotated_at", "status", "created_at", "updated_at"],
  filters: ["tenant_id", "status"],
  json: ["scopes"],
  immutable: ["tenant_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one tenant_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<ApiClient>(sql`
      select ${r.columns} from partner_gateway.api_clients
      where tenant_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
