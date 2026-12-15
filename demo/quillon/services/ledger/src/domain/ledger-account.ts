import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const LedgerAccountStatus = z.enum(["open", "closed"]);
export type LedgerAccountStatus = z.infer<typeof LedgerAccountStatus>;

export const LedgerAccount = z.object({
  id: z.string().uuid(),
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(120),
  kind: z.enum(["asset", "liability", "equity", "income", "expense"]),
  currency: Currency,
  status: LedgerAccountStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type LedgerAccount = z.infer<typeof LedgerAccount>;

const LedgerAccountInput = LedgerAccount.omit({ id: true, created_at: true, updated_at: true, status: true });

export const LedgerAccountCreate = LedgerAccountInput;
export const LedgerAccountPatch = LedgerAccountInput.omit({ code: true, currency: true }).partial();
export type LedgerAccountCreate = z.infer<typeof LedgerAccountCreate>;
export type LedgerAccountPatch = z.infer<typeof LedgerAccountPatch>;

const TRANSITIONS: Readonly<Record<LedgerAccountStatus, readonly LedgerAccountStatus[]>> = {
  open: ["closed"],
  closed: [],
};

export function canTransition(from: LedgerAccountStatus, to: LedgerAccountStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: LedgerAccountStatus, to: LedgerAccountStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `ledger-account: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: LedgerAccountStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
