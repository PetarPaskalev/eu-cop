import { createRepository } from "@quillon/db";
import type { Tenant, TenantCreate, TenantPatch } from "../domain/tenant.js";

/** `partner_gateway.tenants` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const tenantRepo = createRepository<Tenant, TenantCreate, TenantPatch>({
  table: "partner_gateway.tenants",
  columns: ["id", "legal_name", "country", "bic", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});
