import { createRepository } from "@quillon/db";
import type { Merchant, MerchantCreate, MerchantPatch } from "../domain/merchant.js";

/** `merchants.merchants` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const merchantRepo = createRepository<Merchant, MerchantCreate, MerchantPatch>({
  table: "merchants.merchants",
  columns: ["id", "display_name", "legal_name", "mcc", "country", "website", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});
