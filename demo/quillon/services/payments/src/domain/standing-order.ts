import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency, formatMoney } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const StandingOrderStatus = z.enum(["active", "paused", "ended"]);
export type StandingOrderStatus = z.infer<typeof StandingOrderStatus>;

export const StandingOrder = z.object({
  id: z.string().uuid(),
  source_account_id: z.string().uuid(),
  beneficiary_id: z.string().uuid(),
  amount_cents: z.number().int().safe(),
  currency: Currency,
  interval: z.enum(["weekly", "monthly", "quarterly"]),
  next_run_on: IsoDate,
  end_on: IsoDate.nullable(),
  status: StandingOrderStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type StandingOrder = z.infer<typeof StandingOrder>;

const StandingOrderInput = StandingOrder.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkStandingOrder(v: Partial<z.infer<typeof StandingOrderInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const StandingOrderCreate = StandingOrderInput.superRefine(checkStandingOrder);
export const StandingOrderPatch = StandingOrderInput.omit({ source_account_id: true, beneficiary_id: true, currency: true }).partial().superRefine(checkStandingOrder);
export type StandingOrderCreate = z.infer<typeof StandingOrderCreate>;
export type StandingOrderPatch = z.infer<typeof StandingOrderPatch>;

const TRANSITIONS: Readonly<Record<StandingOrderStatus, readonly StandingOrderStatus[]>> = {
  active: ["paused", "ended"],
  paused: ["ended"],
  ended: [],
};

export function canTransition(from: StandingOrderStatus, to: StandingOrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: StandingOrderStatus, to: StandingOrderStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `standing-order: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: StandingOrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function displayAmountCents(row: Pick<StandingOrder, "amount_cents" | "currency">, locale: string): string {
  return formatMoney({ cents: row.amount_cents, currency: row.currency }, locale);
}
