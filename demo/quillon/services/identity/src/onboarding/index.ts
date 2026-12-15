// Market-specific onboarding steps. Each market module adds fields and post-verification hooks.
import type { MarketCode } from "@quillon/config";
import { de } from "./de";
import { fr } from "./fr";
import { nl } from "./nl";

export interface OnboardingModule {
  extraFields: Array<{ name: string; required: boolean; i18nKey: string }>;
  afterVerification(applicationId: string, extracted: Record<string, unknown>): Promise<void>;
}

export const ONBOARDING: Record<MarketCode, OnboardingModule> = { DE: de, FR: fr, NL: nl };
