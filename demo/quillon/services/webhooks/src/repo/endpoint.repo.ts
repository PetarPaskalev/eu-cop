import { createRepository, sql } from "@quillon/db";
import type { Endpoint, EndpointCreate, EndpointPatch } from "../domain/endpoint.js";

/** `webhooks.endpoints` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const endpointRepo = createRepository<Endpoint, EndpointCreate, EndpointPatch>({
  table: "webhooks.endpoints",
  columns: ["id", "owner_tenant_id", "url", "secret_ref", "event_types", "status", "created_at", "updated_at"],
  filters: ["owner_tenant_id", "status"],
  json: ["event_types"],
  immutable: ["owner_tenant_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one owner_tenant_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Endpoint>(sql`
      select ${r.columns} from webhooks.endpoints
      where owner_tenant_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
