import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const JourneyStatus = z.enum(["draft", "active", "paused", "archived"]);
export type JourneyStatus = z.infer<typeof JourneyStatus>;

export const Journey = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  trigger_event: z.string().trim().min(1).max(80),
  steps: z.record(z.string(), z.unknown()),
  status: JourneyStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Journey = z.infer<typeof Journey>;

const JourneyInput = Journey.omit({ id: true, created_at: true, updated_at: true, status: true });

export const JourneyCreate = JourneyInput;
export const JourneyPatch = JourneyInput.partial();
export type JourneyCreate = z.infer<typeof JourneyCreate>;
export type JourneyPatch = z.infer<typeof JourneyPatch>;

const TRANSITIONS: Readonly<Record<JourneyStatus, readonly JourneyStatus[]>> = {
  draft: ["active", "paused", "archived"],
  active: ["paused", "archived"],
  paused: [],
  archived: [],
};

export function canTransition(from: JourneyStatus, to: JourneyStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: JourneyStatus, to: JourneyStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `journey: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: JourneyStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
