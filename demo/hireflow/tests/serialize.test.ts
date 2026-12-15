import { describe, expect, it } from "vitest";
import { toPublicProfile } from "@/lib/candidates/serialize";
import type { CandidateProfile } from "@prisma/client";

const profile = {
  id: "c1",
  userId: "u1",
  handle: "anna-de-vries-7k2",
  isPublic: true,
  firstName: "Anna",
  lastName: "de Vries",
  headline: "Frontend developer",
  phone: "+31612345678",
  country: "NL",
  city: "Utrecht",
  postcode: "3511 AB",
  birthYear: 1994,
  skills: ["React"],
  isStudent: false,
  consentBasis: "contract",
  consentAt: null,
  talentPoolConsent: true,
  premiumUntil: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as CandidateProfile;

describe("toPublicProfile", () => {
  it("does not expose contact details or internal ids", () => {
    const p = toPublicProfile(profile) as Record<string, unknown>;
    expect(p.userId).toBeUndefined();
    expect(p.phone).toBeUndefined();
    expect(p.postcode).toBeUndefined();
    expect(p.birthYear).toBeUndefined();
  });

  it("abbreviates the last name", () => {
    expect(toPublicProfile(profile).displayName).toBe("Anna d.");
  });
});
