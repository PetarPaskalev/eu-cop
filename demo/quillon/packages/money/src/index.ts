import { z } from "zod";

export const Currency = z.enum(["EUR", "GBP", "CHF", "PLN", "SEK", "DKK", "CZK"]);
export type Currency = z.infer<typeof Currency>;

export interface Money {
  cents: number;
  currency: Currency;
}

const DECIMALS: Record<Currency, number> = { EUR: 2, GBP: 2, CHF: 2, PLN: 2, SEK: 2, DKK: 2, CZK: 2 };

export function money(cents: number, currency: Currency = "EUR"): Money {
  if (!Number.isSafeInteger(cents)) throw new RangeError(`not an integer amount: ${cents}`);
  return { cents, currency };
}

export function add(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.cents + b.cents, a.currency);
}

export function subtract(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.cents - b.cents, a.currency);
}

/** Splits an amount into n parts; the remainder cents go to the first parts so the sum is exact. */
export function allocate(total: Money, parts: number): Money[] {
  if (parts <= 0) throw new RangeError("parts must be positive");
  const base = Math.trunc(total.cents / parts);
  const rest = total.cents - base * parts;
  return Array.from({ length: parts }, (_, i) => money(base + (i < rest ? 1 : 0), total.currency));
}

/** Basis points of an amount, rounded half-even (banker's rounding) to whole cents. */
export function bps(amount: Money, basisPoints: number): Money {
  const exact = (amount.cents * basisPoints) / 10_000;
  const floor = Math.floor(exact);
  const diff = exact - floor;
  const rounded = diff > 0.5 || (diff === 0.5 && floor % 2 !== 0) ? floor + 1 : floor;
  return money(rounded, amount.currency);
}

export function formatMoney(m: Money, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: m.currency,
    minimumFractionDigits: DECIMALS[m.currency],
  }).format(m.cents / 10 ** DECIMALS[m.currency]);
}

function assertSameCurrency(a: Money, b: Money) {
  if (a.currency !== b.currency) throw new TypeError(`currency mismatch: ${a.currency} vs ${b.currency}`);
}
