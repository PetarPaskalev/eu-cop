import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Amounts are integer cents (ADR-0008). Never use floating point for money.

export const JournalStatus = z.enum(["pending", "posted", "reversed"]);
export type JournalStatus = z.infer<typeof JournalStatus>;

export const Journal = z.object({
  id: z.string().uuid(),
  source: z.enum(["payments", "cards", "lending", "billing", "fx", "manual"]),
  external_ref: z.string().trim().min(1).max(64),
  posted_at: z.string().datetime({ offset: true }).nullable(),
  status: JournalStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Journal = z.infer<typeof Journal>;

const JournalInput = Journal.omit({ id: true, created_at: true, updated_at: true, status: true });

export const JournalCreate = JournalInput;
export const JournalPatch = JournalInput.partial();
export type JournalCreate = z.infer<typeof JournalCreate>;
export type JournalPatch = z.infer<typeof JournalPatch>;

const TRANSITIONS: Readonly<Record<JournalStatus, readonly JournalStatus[]>> = {
  pending: ["posted", "reversed"],
  posted: ["reversed"],
  reversed: [],
};

export function canTransition(from: JournalStatus, to: JournalStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: JournalStatus, to: JournalStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `journal: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: JournalStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
