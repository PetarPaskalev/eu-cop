import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// Amounts are integer cents (ADR-0008). Never use floating point for money.

export const Entry = z.object({
  id: z.string().uuid(),
  journal_id: z.string().uuid(),
  ledger_account_id: z.string().uuid(),
  direction: z.enum(["debit", "credit"]),
  amount_cents: z.number().int().safe(),
  currency: Currency,
  booked_at: z.string().datetime({ offset: true }),
  value_date: IsoDate,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Entry = z.infer<typeof Entry>;

const EntryInput = Entry.omit({ id: true, created_at: true, updated_at: true });

function checkEntry(v: Partial<z.infer<typeof EntryInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const EntryCreate = EntryInput.superRefine(checkEntry);
export const EntryPatch = EntryInput.omit({ journal_id: true, ledger_account_id: true, currency: true }).partial().superRefine(checkEntry);
export type EntryCreate = z.infer<typeof EntryCreate>;
export type EntryPatch = z.infer<typeof EntryPatch>;
