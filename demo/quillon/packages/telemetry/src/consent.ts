// Cookie/terminal-access consent as stored by the web ConsentBanner (v4).
export const CONSENT_VERSION = 4;
const KEY = "qln_consent";

export interface ConsentState {
  version: number;
  analytics: boolean;
  functional: boolean;
  decidedAt: string;
}

export function readConsent(): ConsentState | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as ConsentState;
    return c.version === CONSENT_VERSION ? c : null; // older banner versions count as "no decision"
  } catch {
    return null;
  }
}

export function writeConsent(c: Omit<ConsentState, "version" | "decidedAt">): ConsentState {
  const state = { ...c, version: CONSENT_VERSION, decidedAt: new Date().toISOString() };
  window.localStorage.setItem(KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent("qln:consent", { detail: state }));
  return state;
}
