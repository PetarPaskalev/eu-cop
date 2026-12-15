import { createRepository, sql } from "@quillon/db";
import type { WebhookConfig, WebhookConfigCreate, WebhookConfigPatch } from "../domain/webhook-config.js";

/** `partner_gateway.webhook_configs` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const webhookConfigRepo = createRepository<WebhookConfig, WebhookConfigCreate, WebhookConfigPatch>({
  table: "partner_gateway.webhook_configs",
  columns: ["id", "tenant_id", "url", "events", "signing_key_ref", "status", "created_at", "updated_at"],
  filters: ["tenant_id", "status"],
  json: ["events"],
  immutable: ["tenant_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one tenant_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<WebhookConfig>(sql`
      select ${r.columns} from partner_gateway.webhook_configs
      where tenant_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
