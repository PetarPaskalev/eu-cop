import { createRepository } from "@quillon/db";
import type { SlaPolicy, SlaPolicyCreate, SlaPolicyPatch } from "../domain/sla-policy.js";

/** `support_desk.sla_policies` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const slaPolicyRepo = createRepository<SlaPolicy, SlaPolicyCreate, SlaPolicyPatch>({
  table: "support_desk.sla_policies",
  columns: ["id", "name", "priority", "first_response_minutes", "resolution_minutes", "status", "created_at", "updated_at"],
  filters: ["priority", "status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});
