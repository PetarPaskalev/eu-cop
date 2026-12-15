import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { isSupportedMarket, locales } from "@quillon/config";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const ProfileStatus = z.enum(["active", "suspended", "closed"]);
export type ProfileStatus = z.infer<typeof ProfileStatus>;

export const Profile = z.object({
  id: z.string().uuid(),
  customer_id: z.string().uuid(),
  display_name: z.string().trim().min(1).max(80),
  preferred_locale: z.string().refine((l) => (locales as readonly string[]).includes(l), "unsupported_locale"),
  timezone: z.string().trim().min(1).max(40),
  home_market: z.string().length(2).refine(isSupportedMarket, "unsupported_market"),
  status: ProfileStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Profile = z.infer<typeof Profile>;

const ProfileInput = Profile.omit({ id: true, created_at: true, updated_at: true, status: true });

export const ProfileCreate = ProfileInput;
export const ProfilePatch = ProfileInput.omit({ customer_id: true }).partial();
export type ProfileCreate = z.infer<typeof ProfileCreate>;
export type ProfilePatch = z.infer<typeof ProfilePatch>;

const TRANSITIONS: Readonly<Record<ProfileStatus, readonly ProfileStatus[]>> = {
  active: ["suspended", "closed"],
  suspended: ["closed"],
  closed: [],
};

export function canTransition(from: ProfileStatus, to: ProfileStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ProfileStatus, to: ProfileStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `profile: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ProfileStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
