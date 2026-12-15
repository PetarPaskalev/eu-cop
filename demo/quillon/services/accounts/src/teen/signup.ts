import { z } from "zod";
import { sql } from "@quillon/db";
import { flag, flagList } from "@quillon/flags";
import { events } from "@quillon/events";
import { TEEN_POLICY, teenEligible } from "./policy";

export const TeenSignup = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.string().date(),
  country: z.string().length(2),
  email: z.string().email(),
  phoneE164: z.string(),
  acceptsTerms: z.literal(true),
  acceptsPrivacy: z.literal(true),   // consent to processing, given by the teen
  parentEmail: z.string().email().optional(),
});

export async function signupTeen(input: unknown) {
  const body = TeenSignup.parse(input);
  if (!flag("teen.enabled") || !flagList("teen.markets").includes(body.country)) throw new Error("teen accounts not available");
  if (!teenEligible(body.dateOfBirth)) throw new Error("age outside teen range");

  const [profile] = await sql<{ id: string }>`
    insert into profiles (first_name, last_name, date_of_birth, country, email, phone_e164, kind, status)
    values (${body.firstName}, ${body.lastName}, ${body.dateOfBirth}, ${body.country}, ${body.email}, ${body.phoneE164}, 'teen', 'active')
    returning id`;

  await sql`
    insert into teen_profiles (profile_id, lawful_basis, consent_given_by, consent_at, parent_email, parent_link_status)
    values (${profile.id}, ${TEEN_POLICY.lawfulBasis}, 'self', now(), ${body.parentEmail ?? null}, ${body.parentEmail ? "invited" : "none"})`;

  if (body.parentEmail) await events.emit("teen.parent.invited", { profileId: profile.id, parentEmail: body.parentEmail });
  await events.emit("accounts.teen.created", { profileId: profile.id });
  return { profileId: profile.id };
}
