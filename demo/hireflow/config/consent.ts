// Cookie / storage consent categories. "necessary" can't be switched off; everything
// else defaults to off and is only enabled by an explicit choice in the banner.

export type ConsentCategory = "necessary" | "analytics" | "marketing";

export const consentConfig = {
  cookieName: "hf_consent",
  version: 4, // bump to re-ask everyone after a change in vendors or purposes
  maxAgeDays: 180,
  categories: {
    necessary: { required: true, default: true, vendors: ["hireflow-session", "stripe"] },
    analytics: { required: false, default: false, vendors: ["posthog-eu"] },
    marketing: { required: false, default: false, vendors: ["linkedin-insight"] },
  } satisfies Record<ConsentCategory, { required: boolean; default: boolean; vendors: string[] }>,
};
