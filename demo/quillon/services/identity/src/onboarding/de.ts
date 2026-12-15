import { sql } from "@quillon/db";
import type { OnboardingModule } from "./index";

// DE: tax identification is collected later by tax-reports (Freistellungsauftrag flow), not at onboarding.
export const de: OnboardingModule = {
  extraFields: [{ name: "birthplace", required: true, i18nKey: "onboarding.fields.birthplace" }],
  async afterVerification(applicationId, extracted) {
    await sql`update onboarding_applications set birthplace = ${extracted.birthplace ?? null}, verified_at = now() where id = ${applicationId}`;
  },
};
