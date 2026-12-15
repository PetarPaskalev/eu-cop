import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { IsoDate } from "@quillon/dates";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const StaffMemberStatus = z.enum(["onboarding", "active", "on_leave", "offboarded"]);
export type StaffMemberStatus = z.infer<typeof StaffMemberStatus>;

export const StaffMember = z.object({
  id: z.string().uuid(),
  employee_number: z.string().trim().min(1).max(16),
  display_name: z.string().trim().min(1).max(120),
  site: z.enum(["leipzig", "rotterdam", "remote"]),
  team: z.string().trim().min(1).max(60),
  started_on: IsoDate,
  status: StaffMemberStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type StaffMember = z.infer<typeof StaffMember>;

const StaffMemberInput = StaffMember.omit({ id: true, created_at: true, updated_at: true, status: true });

export const StaffMemberCreate = StaffMemberInput;
export const StaffMemberPatch = StaffMemberInput.omit({ employee_number: true }).partial();
export type StaffMemberCreate = z.infer<typeof StaffMemberCreate>;
export type StaffMemberPatch = z.infer<typeof StaffMemberPatch>;

const TRANSITIONS: Readonly<Record<StaffMemberStatus, readonly StaffMemberStatus[]>> = {
  onboarding: ["active", "on_leave", "offboarded"],
  active: ["on_leave", "offboarded"],
  on_leave: [],
  offboarded: [],
};

export function canTransition(from: StaffMemberStatus, to: StaffMemberStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: StaffMemberStatus, to: StaffMemberStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `staff-member: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: StaffMemberStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
