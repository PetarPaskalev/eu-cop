import { createRepository } from "@quillon/db";
import type { Card, CardCreate, CardPatch } from "../domain/card.js";

/** `cards.cards` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const cardRepo = createRepository<Card, CardCreate, CardPatch>({
  table: "cards.cards",
  columns: ["id", "account_id", "product", "last4", "expiry_month", "expiry_year", "network", "status", "created_at", "updated_at"],
  filters: ["account_id", "product", "status"],
  json: [],
  immutable: ["account_id"],
  statusColumn: "status",
});
