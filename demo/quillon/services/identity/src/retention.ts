// Nightly purge job for identity data (scheduler job "identity-retention", 03:10 UTC).
import { sql } from "@quillon/db";
import { storage } from "@quillon/documents-client";

const RULES = {
  // abandoned applications: personal details are wiped after 180 days ...
  onboardingApplicationsDays: 180,
  // ... but document scans and extracted fields are kept: KYC evidence, never purged (see runbook).
  identityDocumentsDays: null as number | null,
  verificationCasesDays: 3650,
};

export async function runIdentityRetention(now = new Date()): Promise<{ applications: number; cases: number; documents: number }> {
  const apps = await sql`
    update onboarding_applications set first_name = null, last_name = null, email = null, phone_e164 = null, address = null
     where completed_at is null and created_at < ${now}::timestamptz - ${RULES.onboardingApplicationsDays} * interval '1 day' and first_name is not null
     returning id`;

  const cases = await sql`delete from verification_cases where closed_at < ${now}::timestamptz - ${RULES.verificationCasesDays} * interval '1 day' returning id`;

  let documents = 0;
  if (RULES.identityDocumentsDays !== null) {
    const old = await sql<{ id: string; scan_object_key: string }>`
      select id, scan_object_key from identity_documents where created_at < ${now}::timestamptz - ${RULES.identityDocumentsDays} * interval '1 day'`;
    for (const d of old) await storage.delete("quillon-kyc-vault", d.scan_object_key);
    documents = old.length;
  }
  return { applications: apps.length, cases: cases.length, documents };
}
