import { createRepository } from "@quillon/db";
import type { Profile, ProfileCreate, ProfilePatch } from "../domain/profile.js";

/** `accounts.profiles` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const profileRepo = createRepository<Profile, ProfileCreate, ProfilePatch>({
  table: "accounts.profiles",
  columns: ["id", "customer_id", "display_name", "preferred_locale", "timezone", "home_market", "status", "created_at", "updated_at"],
  filters: ["customer_id", "status"],
  json: [],
  immutable: ["customer_id"],
  statusColumn: "status",
});
