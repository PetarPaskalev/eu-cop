import { createRepository } from "@quillon/db";
import type { Tier, TierCreate, TierPatch } from "../domain/tier.js";

/** `rewards.tiers` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const tierRepo = createRepository<Tier, TierCreate, TierPatch>({
  table: "rewards.tiers",
  columns: ["id", "key", "min_monthly_spend_cents", "rate_multiplier_bps", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: [],
  immutable: ["key"],
  statusColumn: "status",
});
