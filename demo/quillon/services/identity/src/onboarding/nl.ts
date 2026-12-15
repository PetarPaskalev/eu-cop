import { sql } from "@quillon/db";
import type { OnboardingModule } from "./index";

// NL: no BSN at onboarding (only needed for the annual tax statement, collected in tax-reports).
export const nl: OnboardingModule = {
  extraFields: [],
  async afterVerification(applicationId) {
    await sql`update onboarding_applications set verified_at = now() where id = ${applicationId}`;
  },
};
