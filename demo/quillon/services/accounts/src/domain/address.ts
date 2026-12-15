import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { isSupportedMarket } from "@quillon/config";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const AddressStatus = z.enum(["unverified", "verified", "superseded"]);
export type AddressStatus = z.infer<typeof AddressStatus>;

export const Address = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  line1: z.string().trim().min(1).max(120),
  line2: z.string().trim().min(1).max(120).nullable(),
  postal_code: z.string().trim().min(1).max(12),
  city: z.string().trim().min(1).max(80),
  country: z.string().length(2).refine(isSupportedMarket, "unsupported_market"),
  kind: z.enum(["residential", "billing", "delivery"]),
  verified_at: z.string().datetime({ offset: true }).nullable(),
  status: AddressStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Address = z.infer<typeof Address>;

const AddressInput = Address.omit({ id: true, created_at: true, updated_at: true, status: true });

export const AddressCreate = AddressInput;
export const AddressPatch = AddressInput.omit({ profile_id: true }).partial();
export type AddressCreate = z.infer<typeof AddressCreate>;
export type AddressPatch = z.infer<typeof AddressPatch>;

const TRANSITIONS: Readonly<Record<AddressStatus, readonly AddressStatus[]>> = {
  unverified: ["verified", "superseded"],
  verified: ["superseded"],
  superseded: [],
};

export function canTransition(from: AddressStatus, to: AddressStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: AddressStatus, to: AddressStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `address: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: AddressStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
