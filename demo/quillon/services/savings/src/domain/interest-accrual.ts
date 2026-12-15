import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const InterestAccrual = z.object({
  id: z.string().uuid(),
  vault_id: z.string().uuid(),
  accrual_date: IsoDate,
  rate_bps: z.number().int().nonnegative(),
  amount_cents: z.number().int().safe(),
  currency: Currency,
  posted: z.boolean(),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type InterestAccrual = z.infer<typeof InterestAccrual>;

const InterestAccrualInput = InterestAccrual.omit({ id: true, created_at: true, updated_at: true });

function checkInterestAccrual(v: Partial<z.infer<typeof InterestAccrualInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const InterestAccrualCreate = InterestAccrualInput.superRefine(checkInterestAccrual);
export const InterestAccrualPatch = InterestAccrualInput.omit({ vault_id: true, currency: true }).partial().superRefine(checkInterestAccrual);
export type InterestAccrualCreate = z.infer<typeof InterestAccrualCreate>;
export type InterestAccrualPatch = z.infer<typeof InterestAccrualPatch>;
