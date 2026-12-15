import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.

export const Balance = z.object({
  id: z.string().uuid(),
  ledger_account_id: z.string().uuid(),
  as_of: IsoDate,
  available_cents: z.number().int().safe(),
  booked_cents: z.number().int().safe(),
  currency: Currency,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Balance = z.infer<typeof Balance>;

const BalanceInput = Balance.omit({ id: true, created_at: true, updated_at: true });

export const BalanceCreate = BalanceInput;
export const BalancePatch = BalanceInput.omit({ ledger_account_id: true, currency: true }).partial();
export type BalanceCreate = z.infer<typeof BalanceCreate>;
export type BalancePatch = z.infer<typeof BalancePatch>;
