import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency, formatMoney } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const InvoiceStatus = z.enum(["draft", "issued", "paid", "overdue", "void"]);
export type InvoiceStatus = z.infer<typeof InvoiceStatus>;

export const Invoice = z.object({
  id: z.string().uuid(),
  account_id: z.string().uuid(),
  number: z.string().trim().min(1).max(32),
  issued_on: IsoDate,
  due_on: IsoDate,
  net_cents: z.number().int().safe(),
  vat_cents: z.number().int().safe(),
  currency: Currency,
  status: InvoiceStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Invoice = z.infer<typeof Invoice>;

const InvoiceInput = Invoice.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkInvoice(v: Partial<z.infer<typeof InvoiceInput>>, ctx: z.RefinementCtx) {
  if (v.issued_on && v.due_on && v.due_on < v.issued_on) ctx.addIssue({ code: "custom", path: ["due_on"], message: "due_on_before_issued_on" });
  if (v.net_cents !== undefined && v.net_cents < 0) ctx.addIssue({ code: "custom", path: ["net_cents"], message: "negative_amount" });
  if (v.vat_cents !== undefined && v.vat_cents < 0) ctx.addIssue({ code: "custom", path: ["vat_cents"], message: "negative_amount" });
}

export const InvoiceCreate = InvoiceInput.superRefine(checkInvoice);
export const InvoicePatch = InvoiceInput.omit({ account_id: true, number: true, currency: true }).partial().superRefine(checkInvoice);
export type InvoiceCreate = z.infer<typeof InvoiceCreate>;
export type InvoicePatch = z.infer<typeof InvoicePatch>;

const TRANSITIONS: Readonly<Record<InvoiceStatus, readonly InvoiceStatus[]>> = {
  draft: ["issued", "paid", "void"],
  issued: ["paid", "overdue", "void"],
  paid: ["overdue", "void"],
  overdue: [],
  void: [],
};

export function canTransition(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: InvoiceStatus, to: InvoiceStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `invoice: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: InvoiceStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function displayNetCents(row: Pick<Invoice, "net_cents" | "currency">, locale: string): string {
  return formatMoney({ cents: row.net_cents, currency: row.currency }, locale);
}
