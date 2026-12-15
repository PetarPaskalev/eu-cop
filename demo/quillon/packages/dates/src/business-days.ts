import { addDays } from "./index.js";

/** TARGET2 closing days (SEPA settlement). Easter-dependent dates are precomputed per year. */
const TARGET_HOLIDAYS = new Set([
  "2026-01-01", "2026-04-03", "2026-04-06", "2026-05-01", "2026-12-25", "2026-12-26",
  "2027-01-01", "2027-03-26", "2027-03-29", "2027-05-01", "2027-12-25", "2027-12-26",
]);

export function isBusinessDay(isoDate: string): boolean {
  const dow = new Date(`${isoDate}T12:00:00Z`).getUTCDay();
  return dow !== 0 && dow !== 6 && !TARGET_HOLIDAYS.has(isoDate);
}

export function nextBusinessDay(isoDate: string): string {
  let d = isoDate;
  while (!isBusinessDay(d)) d = addDays(d, 1);
  return d;
}

export function addBusinessDays(isoDate: string, n: number): string {
  let d = isoDate;
  let left = n;
  while (left > 0) {
    d = addDays(d, 1);
    if (isBusinessDay(d)) left--;
  }
  return d;
}

/** Ageing buckets for receivables reporting (0-30, 31-60, 61-90, 90+ days past due). */
export function ageingBucket(dueOn: string, today: string): "current" | "1-30" | "31-60" | "61-90" | "90+" {
  const days = Math.round((Date.parse(today) - Date.parse(dueOn)) / 86_400_000);
  if (days <= 0) return "current";
  if (days <= 30) return "1-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}
