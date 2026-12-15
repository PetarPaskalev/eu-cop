import { createRepository } from "@quillon/db";
import type { AuditEvent, AuditEventCreate, AuditEventPatch } from "../domain/audit-event.js";

/** `audit_log.audit_events` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const auditEventRepo = createRepository<AuditEvent, AuditEventCreate, AuditEventPatch>({
  table: "audit_log.audit_events",
  columns: ["id", "actor_id", "actor_kind", "action", "target_type", "target_id", "occurred_at", "metadata", "created_at", "updated_at"],
  filters: ["actor_id", "target_id", "actor_kind"],
  json: ["metadata"],
  immutable: ["actor_id", "target_id"],
  statusColumn: null,
});
