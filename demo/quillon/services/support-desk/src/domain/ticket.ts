import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const TicketStatus = z.enum(["new", "open", "pending", "solved", "closed"]);
export type TicketStatus = z.infer<typeof TicketStatus>;

export const Ticket = z.object({
  id: z.string().uuid(),
  requester_profile_id: z.string().uuid(),
  subject: z.string().trim().min(1).max(200),
  channel: z.enum(["app", "email", "phone"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  assignee_id: z.string().uuid().nullable(),
  status: TicketStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Ticket = z.infer<typeof Ticket>;

const TicketInput = Ticket.omit({ id: true, created_at: true, updated_at: true, status: true });

export const TicketCreate = TicketInput;
export const TicketPatch = TicketInput.omit({ requester_profile_id: true }).partial();
export type TicketCreate = z.infer<typeof TicketCreate>;
export type TicketPatch = z.infer<typeof TicketPatch>;

const TRANSITIONS: Readonly<Record<TicketStatus, readonly TicketStatus[]>> = {
  new: ["open", "pending", "closed"],
  open: ["pending", "solved", "closed"],
  pending: ["solved", "closed"],
  solved: [],
  closed: [],
};

export function canTransition(from: TicketStatus, to: TicketStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: TicketStatus, to: TicketStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `ticket: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: TicketStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
