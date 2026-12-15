import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Keep field names aligned with openapi/cards.yaml — the contract tests diff both.

export const CardControl = z.object({
  id: z.string().uuid(),
  card_id: z.string().uuid(),
  online_payments: z.boolean(),
  contactless: z.boolean(),
  atm_withdrawals: z.boolean(),
  abroad: z.boolean(),
  daily_spend_cents: z.number().int().safe(),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type CardControl = z.infer<typeof CardControl>;

const CardControlInput = CardControl.omit({ id: true, created_at: true, updated_at: true });

function checkCardControl(v: Partial<z.infer<typeof CardControlInput>>, ctx: z.RefinementCtx) {
  if (v.daily_spend_cents !== undefined && v.daily_spend_cents < 0) ctx.addIssue({ code: "custom", path: ["daily_spend_cents"], message: "negative_amount" });
}

export const CardControlCreate = CardControlInput.superRefine(checkCardControl);
export const CardControlPatch = CardControlInput.omit({ card_id: true }).partial().superRefine(checkCardControl);
export type CardControlCreate = z.infer<typeof CardControlCreate>;
export type CardControlPatch = z.infer<typeof CardControlPatch>;
