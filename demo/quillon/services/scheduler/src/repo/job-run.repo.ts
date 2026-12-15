import { createRepository } from "@quillon/db";
import type { JobRun, JobRunCreate, JobRunPatch } from "../domain/job-run.js";

/** `scheduler.job_runs` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const jobRunRepo = createRepository<JobRun, JobRunCreate, JobRunPatch>({
  table: "scheduler.job_runs",
  columns: ["id", "job_id", "started_at", "finished_at", "attempt", "status", "created_at", "updated_at"],
  filters: ["job_id", "status"],
  json: [],
  immutable: ["job_id"],
  statusColumn: "status",
});
