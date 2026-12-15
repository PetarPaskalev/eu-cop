import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const JobRunStatus = z.enum(["running", "succeeded", "failed", "timed_out"]);
export type JobRunStatus = z.infer<typeof JobRunStatus>;

export const JobRun = z.object({
  id: z.string().uuid(),
  job_id: z.string().uuid(),
  started_at: z.string().datetime({ offset: true }),
  finished_at: z.string().datetime({ offset: true }).nullable(),
  attempt: z.number().int().nonnegative(),
  status: JobRunStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type JobRun = z.infer<typeof JobRun>;

const JobRunInput = JobRun.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkJobRun(v: Partial<z.infer<typeof JobRunInput>>, ctx: z.RefinementCtx) {
  if (v.started_at && v.finished_at && v.finished_at < v.started_at) ctx.addIssue({ code: "custom", path: ["finished_at"], message: "finished_at_before_started_at" });
}

export const JobRunCreate = JobRunInput.superRefine(checkJobRun);
export const JobRunPatch = JobRunInput.omit({ job_id: true }).partial().superRefine(checkJobRun);
export type JobRunCreate = z.infer<typeof JobRunCreate>;
export type JobRunPatch = z.infer<typeof JobRunPatch>;

const TRANSITIONS: Readonly<Record<JobRunStatus, readonly JobRunStatus[]>> = {
  running: ["succeeded", "failed", "timed_out"],
  succeeded: ["failed", "timed_out"],
  failed: [],
  timed_out: [],
};

export function canTransition(from: JobRunStatus, to: JobRunStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: JobRunStatus, to: JobRunStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `job-run: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: JobRunStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
