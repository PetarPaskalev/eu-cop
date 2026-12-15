import { consentConfig, type ConsentCategory } from "@/config/consent";

export type ConsentState = Record<ConsentCategory, boolean> & { version: number };

export function defaultConsent(): ConsentState {
  return { necessary: true, analytics: false, marketing: false, version: consentConfig.version };
}

export function readConsent(cookieValue: string | undefined): ConsentState {
  if (!cookieValue) return defaultConsent();
  try {
    const parsed = JSON.parse(decodeURIComponent(cookieValue)) as Partial<ConsentState>;
    // Stale consent (older banner version) counts as no consent.
    if (parsed.version !== consentConfig.version) return defaultConsent();
    return {
      necessary: true,
      analytics: parsed.analytics === true,
      marketing: parsed.marketing === true,
      version: consentConfig.version,
    };
  } catch {
    return defaultConsent();
  }
}

export function serializeConsent(state: ConsentState): string {
  return encodeURIComponent(JSON.stringify(state));
}
