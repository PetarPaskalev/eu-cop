import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const CoverageStatus = z.enum(["active", "removed"]);
export type CoverageStatus = z.infer<typeof CoverageStatus>;

export const Coverage = z.object({
  id: z.string().uuid(),
  policy_id: z.string().uuid(),
  code: z.string().trim().min(1).max(32),
  sum_insured_cents: z.number().int().safe(),
  deductible_cents: z.number().int().safe(),
  status: CoverageStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Coverage = z.infer<typeof Coverage>;

const CoverageInput = Coverage.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkCoverage(v: Partial<z.infer<typeof CoverageInput>>, ctx: z.RefinementCtx) {
  if (v.sum_insured_cents !== undefined && v.sum_insured_cents < 0) ctx.addIssue({ code: "custom", path: ["sum_insured_cents"], message: "negative_amount" });
  if (v.deductible_cents !== undefined && v.deductible_cents < 0) ctx.addIssue({ code: "custom", path: ["deductible_cents"], message: "negative_amount" });
}

export const CoverageCreate = CoverageInput.superRefine(checkCoverage);
export const CoveragePatch = CoverageInput.omit({ policy_id: true, code: true }).partial().superRefine(checkCoverage);
export type CoverageCreate = z.infer<typeof CoverageCreate>;
export type CoveragePatch = z.infer<typeof CoveragePatch>;

const TRANSITIONS: Readonly<Record<CoverageStatus, readonly CoverageStatus[]>> = {
  active: ["removed"],
  removed: [],
};

export function canTransition(from: CoverageStatus, to: CoverageStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: CoverageStatus, to: CoverageStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `coverage: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: CoverageStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
