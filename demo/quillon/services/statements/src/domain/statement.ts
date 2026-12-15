import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.

export const StatementStatus = z.enum(["pending", "generated", "delivered", "failed"]);
export type StatementStatus = z.infer<typeof StatementStatus>;

export const Statement = z.object({
  id: z.string().uuid(),
  account_id: z.string().uuid(),
  period_start: IsoDate,
  period_end: IsoDate,
  opening_cents: z.number().int().safe(),
  closing_cents: z.number().int().safe(),
  currency: Currency,
  status: StatementStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Statement = z.infer<typeof Statement>;

const StatementInput = Statement.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkStatement(v: Partial<z.infer<typeof StatementInput>>, ctx: z.RefinementCtx) {
  if (v.period_start && v.period_end && v.period_end < v.period_start) ctx.addIssue({ code: "custom", path: ["period_end"], message: "period_end_before_period_start" });
}

export const StatementCreate = StatementInput.superRefine(checkStatement);
export const StatementPatch = StatementInput.omit({ account_id: true, currency: true }).partial().superRefine(checkStatement);
export type StatementCreate = z.infer<typeof StatementCreate>;
export type StatementPatch = z.infer<typeof StatementPatch>;

const TRANSITIONS: Readonly<Record<StatementStatus, readonly StatementStatus[]>> = {
  pending: ["generated", "delivered", "failed"],
  generated: ["delivered", "failed"],
  delivered: [],
  failed: [],
};

export function canTransition(from: StatementStatus, to: StatementStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: StatementStatus, to: StatementStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `statement: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: StatementStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function isEffectiveOn(row: Pick<Statement, "period_start" | "period_end">, day: string): boolean {
  return row.period_start <= day && (row.period_end == null || day <= row.period_end);
}
