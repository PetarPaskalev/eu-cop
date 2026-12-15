import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { compactIban, isValidIban } from "@quillon/ids";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const BeneficiaryStatus = z.enum(["active", "blocked", "deleted"]);
export type BeneficiaryStatus = z.infer<typeof BeneficiaryStatus>;

export const Beneficiary = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  name: z.string().trim().min(1).max(140),
  iban: z.string().transform(compactIban).refine(isValidIban, "invalid_iban"),
  bic: z.string().regex(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/).nullable(),
  nickname: z.string().trim().min(1).max(60).nullable(),
  name_check: z.enum(["match", "close_match", "no_match", "unavailable"]),
  status: BeneficiaryStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Beneficiary = z.infer<typeof Beneficiary>;

const BeneficiaryInput = Beneficiary.omit({ id: true, created_at: true, updated_at: true, status: true });

export const BeneficiaryCreate = BeneficiaryInput;
export const BeneficiaryPatch = BeneficiaryInput.omit({ profile_id: true }).partial();
export type BeneficiaryCreate = z.infer<typeof BeneficiaryCreate>;
export type BeneficiaryPatch = z.infer<typeof BeneficiaryPatch>;

const TRANSITIONS: Readonly<Record<BeneficiaryStatus, readonly BeneficiaryStatus[]>> = {
  active: ["blocked", "deleted"],
  blocked: ["deleted"],
  deleted: [],
};

export function canTransition(from: BeneficiaryStatus, to: BeneficiaryStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: BeneficiaryStatus, to: BeneficiaryStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `beneficiary: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: BeneficiaryStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
