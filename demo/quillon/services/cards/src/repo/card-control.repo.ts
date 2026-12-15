import { createRepository } from "@quillon/db";
import type { CardControl, CardControlCreate, CardControlPatch } from "../domain/card-control.js";

/** `cards.card_controls` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const cardControlRepo = createRepository<CardControl, CardControlCreate, CardControlPatch>({
  table: "cards.card_controls",
  columns: ["id", "card_id", "online_payments", "contactless", "atm_withdrawals", "abroad", "daily_spend_cents", "created_at", "updated_at"],
  filters: ["card_id"],
  json: [],
  immutable: ["card_id"],
  statusColumn: null,
});
