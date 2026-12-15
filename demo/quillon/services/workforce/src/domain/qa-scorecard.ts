import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const QaScorecardStatus = z.enum(["draft", "submitted", "acknowledged"]);
export type QaScorecardStatus = z.infer<typeof QaScorecardStatus>;

export const QaScorecard = z.object({
  id: z.string().uuid(),
  staff_member_id: z.string().uuid(),
  call_record_id: z.string().uuid(),
  reviewer_id: z.string().uuid(),
  greeting_followed: z.boolean(),
  identity_verified: z.boolean(),
  resolution_correct: z.boolean(),
  script_adherence_pct: z.number().int().min(0).max(100),
  notes: z.string().max(20_000).nullable(),
  status: QaScorecardStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type QaScorecard = z.infer<typeof QaScorecard>;

const QaScorecardInput = QaScorecard.omit({ id: true, created_at: true, updated_at: true, status: true });

export const QaScorecardCreate = QaScorecardInput;
export const QaScorecardPatch = QaScorecardInput.omit({ staff_member_id: true, call_record_id: true, reviewer_id: true }).partial();
export type QaScorecardCreate = z.infer<typeof QaScorecardCreate>;
export type QaScorecardPatch = z.infer<typeof QaScorecardPatch>;

const TRANSITIONS: Readonly<Record<QaScorecardStatus, readonly QaScorecardStatus[]>> = {
  draft: ["submitted", "acknowledged"],
  submitted: ["acknowledged"],
  acknowledged: [],
};

export function canTransition(from: QaScorecardStatus, to: QaScorecardStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: QaScorecardStatus, to: QaScorecardStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `qa-scorecard: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: QaScorecardStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
