import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { JobRunCreate, JobRunPatch, JobRunStatus, assertTransition } from "../domain/job-run.js";
import { jobRunRepo } from "../repo/job-run.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "scheduler",
  resource: "job-runs",
  repo: jobRunRepo,
  create: JobRunCreate,
  patch: JobRunPatch,
  filters: z.object({
    job_id: z.string().uuid().optional(),
    status: z.enum(["running", "succeeded", "failed", "timed_out"]).optional(),
  }),
  events: { created: "scheduler.job_run.created", updated: "scheduler.job_run.updated" },
  transitions: { schema: JobRunStatus, assert: assertTransition, event: "scheduler.job_run.status_changed" },
  deletable: false,
});
