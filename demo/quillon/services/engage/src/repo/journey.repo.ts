import { createRepository } from "@quillon/db";
import type { Journey, JourneyCreate, JourneyPatch } from "../domain/journey.js";

/** `engage.journeys` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const journeyRepo = createRepository<Journey, JourneyCreate, JourneyPatch>({
  table: "engage.journeys",
  columns: ["id", "name", "trigger_event", "steps", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: ["steps"],
  immutable: [],
  statusColumn: "status",
});
