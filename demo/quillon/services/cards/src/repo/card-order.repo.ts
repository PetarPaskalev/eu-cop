import { createRepository } from "@quillon/db";
import type { CardOrder, CardOrderCreate, CardOrderPatch } from "../domain/card-order.js";

/** `cards.card_orders` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const cardOrderRepo = createRepository<CardOrder, CardOrderCreate, CardOrderPatch>({
  table: "cards.card_orders",
  columns: ["id", "card_id", "address_id", "carrier", "tracking_number", "status", "created_at", "updated_at"],
  filters: ["card_id", "address_id", "carrier", "status"],
  json: [],
  immutable: ["card_id", "address_id"],
  statusColumn: "status",
});
