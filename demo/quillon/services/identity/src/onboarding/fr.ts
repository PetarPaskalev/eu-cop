import { sql } from "@quillon/db";
import { isValidNir, normaliseNir } from "@quillon/validation/fr";
import type { OnboardingModule } from "./index";

// FR: we ask for the numéro de sécurité sociale (NIR) up front and also take it from the payslip
// extracted by Verifier. The NIR is the most stable identifier we have for French customers, so it is
// used as identity_key to detect duplicate accounts and returning applicants (ONB-512).
export const fr: OnboardingModule = {
  extraFields: [
    { name: "nir", required: true, i18nKey: "onboarding.fields.nir" },
    { name: "birthplace", required: true, i18nKey: "onboarding.fields.birthplace" },
  ],
  async afterVerification(applicationId, extracted) {
    const typed = await sql<{ nir: string | null }>`select nir from onboarding_applications where id = ${applicationId}`;
    const nir = normaliseNir(String(extracted.fr_nir ?? typed[0]?.nir ?? ""));
    if (!isValidNir(nir)) throw new Error("invalid NIR");

    const dup = await sql`select profile_id from identity_documents where identity_key = ${nir} and profile_id is not null limit 1`;
    if (dup.length) await sql`update onboarding_applications set duplicate_of = ${dup[0].profile_id} where id = ${applicationId}`;

    await sql`update identity_documents set nir = ${nir}, identity_key = ${nir} where application_id = ${applicationId}`;
    await sql`update onboarding_applications set verified_at = now() where id = ${applicationId}`;
  },
};
