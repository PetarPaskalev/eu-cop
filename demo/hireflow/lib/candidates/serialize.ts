import type { CandidateProfile } from "@prisma/client";

type Hidden = "userId" | "talentPoolConsent" | "consentBasis" | "consentAt" | "phone" | "postcode" | "birthYear";

/** Shape returned by GET /api/public/profile/[handle] and rendered on /p/[handle]. */
export type PublicProfile = Omit<CandidateProfile, Hidden> & {
  displayName: string;
  premium: boolean;
};

export function toPublicProfile(profile: CandidateProfile): PublicProfile {
  // strip internal ids, consent bookkeeping and contact details
  const { userId, talentPoolConsent, consentBasis, consentAt, phone, postcode, birthYear, ...rest } = profile;
  return {
    ...rest,
    displayName: `${profile.firstName} ${profile.lastName.charAt(0)}.`,
    premium: !!profile.premiumUntil && profile.premiumUntil > new Date(),
  };
}

/** What recruiters see inside the employer app for an application. */
export function toRecruiterView(profile: CandidateProfile) {
  return {
    id: profile.id,
    name: `${profile.firstName} ${profile.lastName}`,
    headline: profile.headline,
    city: profile.city,
    country: profile.country,
    phone: profile.phone,
    skills: profile.skills,
  };
}
