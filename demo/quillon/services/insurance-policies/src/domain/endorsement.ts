import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { IsoDate } from "@quillon/dates";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const EndorsementStatus = z.enum(["draft", "issued"]);
export type EndorsementStatus = z.infer<typeof EndorsementStatus>;

export const Endorsement = z.object({
  id: z.string().uuid(),
  policy_id: z.string().uuid(),
  effective_on: IsoDate,
  change_type: z.enum(["address", "coverage_add", "coverage_remove", "beneficiary"]),
  status: EndorsementStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Endorsement = z.infer<typeof Endorsement>;

const EndorsementInput = Endorsement.omit({ id: true, created_at: true, updated_at: true, status: true });

export const EndorsementCreate = EndorsementInput;
export const EndorsementPatch = EndorsementInput.omit({ policy_id: true }).partial();
export type EndorsementCreate = z.infer<typeof EndorsementCreate>;
export type EndorsementPatch = z.infer<typeof EndorsementPatch>;

const TRANSITIONS: Readonly<Record<EndorsementStatus, readonly EndorsementStatus[]>> = {
  draft: ["issued"],
  issued: [],
};

export function canTransition(from: EndorsementStatus, to: EndorsementStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: EndorsementStatus, to: EndorsementStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `endorsement: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: EndorsementStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
