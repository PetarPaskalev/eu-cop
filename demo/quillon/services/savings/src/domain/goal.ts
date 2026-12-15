import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// Keep field names aligned with openapi/savings.yaml — the contract tests diff both.

export const GoalStatus = z.enum(["active", "reached", "archived"]);
export type GoalStatus = z.infer<typeof GoalStatus>;

export const Goal = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  target_cents: z.number().int().safe(),
  saved_cents: z.number().int().safe(),
  currency: Currency,
  target_date: IsoDate.nullable(),
  status: GoalStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Goal = z.infer<typeof Goal>;

const GoalInput = Goal.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkGoal(v: Partial<z.infer<typeof GoalInput>>, ctx: z.RefinementCtx) {
  if (v.target_cents !== undefined && v.target_cents < 0) ctx.addIssue({ code: "custom", path: ["target_cents"], message: "negative_amount" });
  if (v.saved_cents !== undefined && v.saved_cents < 0) ctx.addIssue({ code: "custom", path: ["saved_cents"], message: "negative_amount" });
}

export const GoalCreate = GoalInput.superRefine(checkGoal);
export const GoalPatch = GoalInput.omit({ profile_id: true, currency: true }).partial().superRefine(checkGoal);
export type GoalCreate = z.infer<typeof GoalCreate>;
export type GoalPatch = z.infer<typeof GoalPatch>;

const TRANSITIONS: Readonly<Record<GoalStatus, readonly GoalStatus[]>> = {
  active: ["reached", "archived"],
  reached: ["archived"],
  archived: [],
};

export function canTransition(from: GoalStatus, to: GoalStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: GoalStatus, to: GoalStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `goal: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: GoalStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
