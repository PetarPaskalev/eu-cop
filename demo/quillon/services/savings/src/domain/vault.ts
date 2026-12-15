import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { compactIban, isValidIban } from "@quillon/ids";
import { IsoDate } from "@quillon/dates";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const VaultStatus = z.enum(["open", "closing", "closed"]);
export type VaultStatus = z.infer<typeof VaultStatus>;

export const Vault = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  iban: z.string().transform(compactIban).refine(isValidIban, "invalid_iban").nullable(),
  interest_bps: z.number().int().nonnegative(),
  opened_on: IsoDate,
  status: VaultStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Vault = z.infer<typeof Vault>;

const VaultInput = Vault.omit({ id: true, created_at: true, updated_at: true, status: true });

export const VaultCreate = VaultInput;
export const VaultPatch = VaultInput.omit({ profile_id: true }).partial();
export type VaultCreate = z.infer<typeof VaultCreate>;
export type VaultPatch = z.infer<typeof VaultPatch>;

const TRANSITIONS: Readonly<Record<VaultStatus, readonly VaultStatus[]>> = {
  open: ["closing", "closed"],
  closing: ["closed"],
  closed: [],
};

export function canTransition(from: VaultStatus, to: VaultStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: VaultStatus, to: VaultStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `vault: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: VaultStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
