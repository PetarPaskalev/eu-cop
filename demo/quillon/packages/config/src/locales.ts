export const LOCALES = ["en", "de", "fr", "nl"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const NAMESPACES = [
  "common", "onboarding", "cards", "payments", "savings", "budgeting", "statements", "settings", "errors",
  "notifications", "insurance", "disputes", "rewards", "help", "billing", "voice", "messaging", "teen",
] as const;

export function isLocale(x: string): x is Locale {
  return (LOCALES as readonly string[]).includes(x);
}

/** Lower-case alias used by zod refinements in the services. */
export const locales = LOCALES;
