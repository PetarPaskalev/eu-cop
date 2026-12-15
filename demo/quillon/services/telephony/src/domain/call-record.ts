import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const CallRecordStatus = z.enum(["ringing", "connected", "completed", "failed"]);
export type CallRecordStatus = z.infer<typeof CallRecordStatus>;

export const CallRecord = z.object({
  id: z.string().uuid(),
  number_id: z.string().uuid(),
  queue_id: z.string().uuid(),
  direction: z.enum(["inbound", "outbound"]),
  started_at: z.string().datetime({ offset: true }),
  ended_at: z.string().datetime({ offset: true }).nullable(),
  duration_seconds: z.number().int().nonnegative(),
  disposition: z.enum(["resolved", "handed_over", "abandoned", "callback"]),
  status: CallRecordStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type CallRecord = z.infer<typeof CallRecord>;

const CallRecordInput = CallRecord.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkCallRecord(v: Partial<z.infer<typeof CallRecordInput>>, ctx: z.RefinementCtx) {
  if (v.started_at && v.ended_at && v.ended_at < v.started_at) ctx.addIssue({ code: "custom", path: ["ended_at"], message: "ended_at_before_started_at" });
}

export const CallRecordCreate = CallRecordInput.superRefine(checkCallRecord);
export const CallRecordPatch = CallRecordInput.omit({ number_id: true, queue_id: true }).partial().superRefine(checkCallRecord);
export type CallRecordCreate = z.infer<typeof CallRecordCreate>;
export type CallRecordPatch = z.infer<typeof CallRecordPatch>;

const TRANSITIONS: Readonly<Record<CallRecordStatus, readonly CallRecordStatus[]>> = {
  ringing: ["connected", "completed", "failed"],
  connected: ["completed", "failed"],
  completed: [],
  failed: [],
};

export function canTransition(from: CallRecordStatus, to: CallRecordStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: CallRecordStatus, to: CallRecordStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `call-record: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: CallRecordStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
