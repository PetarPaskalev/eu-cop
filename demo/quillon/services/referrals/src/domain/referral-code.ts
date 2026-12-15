import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { IsoDate } from "@quillon/dates";

// Keep field names aligned with openapi/referrals.yaml — the contract tests diff both.

export const ReferralCodeStatus = z.enum(["active", "exhausted", "expired"]);
export type ReferralCodeStatus = z.infer<typeof ReferralCodeStatus>;

export const ReferralCode = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  code: z.string().trim().min(1).max(12),
  max_uses: z.number().int().nonnegative(),
  uses: z.number().int().nonnegative(),
  expires_on: IsoDate.nullable(),
  status: ReferralCodeStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type ReferralCode = z.infer<typeof ReferralCode>;

const ReferralCodeInput = ReferralCode.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkReferralCode(v: Partial<z.infer<typeof ReferralCodeInput>>, ctx: z.RefinementCtx) {
  if (v.uses !== undefined && v.max_uses !== undefined && v.uses > v.max_uses) ctx.addIssue({ code: "custom", path: ["uses"], message: "uses_exceed_max" });
}

export const ReferralCodeCreate = ReferralCodeInput.superRefine(checkReferralCode);
export const ReferralCodePatch = ReferralCodeInput.omit({ profile_id: true, code: true }).partial().superRefine(checkReferralCode);
export type ReferralCodeCreate = z.infer<typeof ReferralCodeCreate>;
export type ReferralCodePatch = z.infer<typeof ReferralCodePatch>;

const TRANSITIONS: Readonly<Record<ReferralCodeStatus, readonly ReferralCodeStatus[]>> = {
  active: ["exhausted", "expired"],
  exhausted: ["expired"],
  expired: [],
};

export function canTransition(from: ReferralCodeStatus, to: ReferralCodeStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ReferralCodeStatus, to: ReferralCodeStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `referral-code: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ReferralCodeStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function isPastExpiresOn(row: Pick<ReferralCode, "expires_on">, now: Date = new Date()): boolean {
  return row.expires_on != null && new Date(row.expires_on).getTime() < now.getTime();
}
