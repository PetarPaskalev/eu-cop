import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Keep field names aligned with openapi/accounts.yaml — the contract tests diff both.

export const DeviceStatus = z.enum(["pending", "trusted", "revoked"]);
export type DeviceStatus = z.infer<typeof DeviceStatus>;

export const Device = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  platform: z.enum(["ios", "android", "web"]),
  os_version: z.string().trim().min(1).max(20),
  app_version: z.string().trim().min(1).max(20),
  push_capable: z.boolean(),
  last_seen_at: z.string().datetime({ offset: true }),
  trusted: z.boolean(),
  status: DeviceStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Device = z.infer<typeof Device>;

const DeviceInput = Device.omit({ id: true, created_at: true, updated_at: true, status: true });

export const DeviceCreate = DeviceInput;
export const DevicePatch = DeviceInput.omit({ profile_id: true }).partial();
export type DeviceCreate = z.infer<typeof DeviceCreate>;
export type DevicePatch = z.infer<typeof DevicePatch>;

const TRANSITIONS: Readonly<Record<DeviceStatus, readonly DeviceStatus[]>> = {
  pending: ["trusted", "revoked"],
  trusted: ["revoked"],
  revoked: [],
};

export function canTransition(from: DeviceStatus, to: DeviceStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: DeviceStatus, to: DeviceStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `device: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: DeviceStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
