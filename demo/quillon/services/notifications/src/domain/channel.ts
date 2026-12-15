import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.

export const ChannelStatus = z.enum(["enabled", "disabled"]);
export type ChannelStatus = z.infer<typeof ChannelStatus>;

export const Channel = z.object({
  id: z.string().uuid(),
  key: z.string().trim().min(1).max(60),
  transport: z.enum(["push", "email", "in_app"]),
  priority: z.enum(["low", "normal", "critical"]),
  status: ChannelStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Channel = z.infer<typeof Channel>;

const ChannelInput = Channel.omit({ id: true, created_at: true, updated_at: true, status: true });

export const ChannelCreate = ChannelInput;
export const ChannelPatch = ChannelInput.omit({ key: true }).partial();
export type ChannelCreate = z.infer<typeof ChannelCreate>;
export type ChannelPatch = z.infer<typeof ChannelPatch>;

const TRANSITIONS: Readonly<Record<ChannelStatus, readonly ChannelStatus[]>> = {
  enabled: ["disabled"],
  disabled: [],
};

export function canTransition(from: ChannelStatus, to: ChannelStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ChannelStatus, to: ChannelStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `channel: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ChannelStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
