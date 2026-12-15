import { createRepository } from "@quillon/db";
import type { Job, JobCreate, JobPatch } from "../domain/job.js";

/** `scheduler.jobs` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const jobRepo = createRepository<Job, JobCreate, JobPatch>({
  table: "scheduler.jobs",
  columns: ["id", "name", "cron", "timezone", "target_service", "payload", "enabled", "created_at", "updated_at"],
  filters: [],
  json: ["payload"],
  immutable: [],
  statusColumn: null,
});
