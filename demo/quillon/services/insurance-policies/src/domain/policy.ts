import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency, formatMoney } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const PolicyStatus = z.enum(["quoted", "active", "lapsed", "ended"]);
export type PolicyStatus = z.infer<typeof PolicyStatus>;

export const Policy = z.object({
  id: z.string().uuid(),
  holder_profile_id: z.string().uuid(),
  product: z.enum(["travel", "device", "health_topup", "liability"]),
  policy_number: z.string().trim().min(1).max(24),
  starts_on: IsoDate,
  ends_on: IsoDate.nullable(),
  premium_cents: z.number().int().safe(),
  currency: Currency,
  status: PolicyStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Policy = z.infer<typeof Policy>;

const PolicyInput = Policy.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkPolicy(v: Partial<z.infer<typeof PolicyInput>>, ctx: z.RefinementCtx) {
  if (v.starts_on && v.ends_on && v.ends_on < v.starts_on) ctx.addIssue({ code: "custom", path: ["ends_on"], message: "ends_on_before_starts_on" });
  if (v.premium_cents !== undefined && v.premium_cents < 0) ctx.addIssue({ code: "custom", path: ["premium_cents"], message: "negative_amount" });
}

export const PolicyCreate = PolicyInput.superRefine(checkPolicy);
export const PolicyPatch = PolicyInput.omit({ holder_profile_id: true, policy_number: true, currency: true }).partial().superRefine(checkPolicy);
export type PolicyCreate = z.infer<typeof PolicyCreate>;
export type PolicyPatch = z.infer<typeof PolicyPatch>;

const TRANSITIONS: Readonly<Record<PolicyStatus, readonly PolicyStatus[]>> = {
  quoted: ["active", "lapsed", "ended"],
  active: ["lapsed", "ended"],
  lapsed: [],
  ended: [],
};

export function canTransition(from: PolicyStatus, to: PolicyStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: PolicyStatus, to: PolicyStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `policy: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: PolicyStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function displayPremiumCents(row: Pick<Policy, "premium_cents" | "currency">, locale: string): string {
  return formatMoney({ cents: row.premium_cents, currency: row.currency }, locale);
}

export function isEffectiveOn(row: Pick<Policy, "starts_on" | "ends_on">, day: string): boolean {
  return row.starts_on <= day && (row.ends_on == null || day <= row.ends_on);
}
