import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const QueueStatus = z.enum(["open", "closed", "overflow"]);
export type QueueStatus = z.infer<typeof QueueStatus>;

export const Queue = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  skill_id: z.string().uuid().nullable(),
  target_answer_seconds: z.number().int().nonnegative(),
  max_wait_seconds: z.number().int().nonnegative(),
  status: QueueStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Queue = z.infer<typeof Queue>;

const QueueInput = Queue.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkQueue(v: Partial<z.infer<typeof QueueInput>>, ctx: z.RefinementCtx) {
  if (v.target_answer_seconds !== undefined && v.max_wait_seconds !== undefined && v.max_wait_seconds < v.target_answer_seconds) ctx.addIssue({ code: "custom", path: ["max_wait_seconds"], message: "max_wait_below_target" });
}

export const QueueCreate = QueueInput.superRefine(checkQueue);
export const QueuePatch = QueueInput.partial().superRefine(checkQueue);
export type QueueCreate = z.infer<typeof QueueCreate>;
export type QueuePatch = z.infer<typeof QueuePatch>;

const TRANSITIONS: Readonly<Record<QueueStatus, readonly QueueStatus[]>> = {
  open: ["closed", "overflow"],
  closed: ["overflow"],
  overflow: [],
};

export function canTransition(from: QueueStatus, to: QueueStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: QueueStatus, to: QueueStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `queue: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: QueueStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
