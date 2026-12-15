import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { IsoDate } from "@quillon/dates";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.

export const ChargebackStatus = z.enum(["pending", "accepted", "rejected"]);
export type ChargebackStatus = z.infer<typeof ChargebackStatus>;

export const Chargeback = z.object({
  id: z.string().uuid(),
  dispute_id: z.string().uuid(),
  network_ref: z.string().trim().min(1).max(40),
  stage: z.enum(["first_chargeback", "representment", "pre_arbitration", "arbitration"]),
  due_by: IsoDate,
  status: ChargebackStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Chargeback = z.infer<typeof Chargeback>;

const ChargebackInput = Chargeback.omit({ id: true, created_at: true, updated_at: true, status: true });

export const ChargebackCreate = ChargebackInput;
export const ChargebackPatch = ChargebackInput.omit({ dispute_id: true }).partial();
export type ChargebackCreate = z.infer<typeof ChargebackCreate>;
export type ChargebackPatch = z.infer<typeof ChargebackPatch>;

const TRANSITIONS: Readonly<Record<ChargebackStatus, readonly ChargebackStatus[]>> = {
  pending: ["accepted", "rejected"],
  accepted: ["rejected"],
  rejected: [],
};

export function canTransition(from: ChargebackStatus, to: ChargebackStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ChargebackStatus, to: ChargebackStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `chargeback: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ChargebackStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function isPastDueBy(row: Pick<Chargeback, "due_by">, now: Date = new Date()): boolean {
  return row.due_by != null && new Date(row.due_by).getTime() < now.getTime();
}
