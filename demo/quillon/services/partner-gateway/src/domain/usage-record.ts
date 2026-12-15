import { z } from "zod";
import { DomainError } from "@quillon/errors";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.

export const UsageRecordStatus = z.enum(["open", "closed", "invoiced"]);
export type UsageRecordStatus = z.infer<typeof UsageRecordStatus>;

export const UsageRecord = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  api_calls: z.number().int().nonnegative(),
  active_end_users: z.number().int().nonnegative(),
  status: UsageRecordStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type UsageRecord = z.infer<typeof UsageRecord>;

const UsageRecordInput = UsageRecord.omit({ id: true, created_at: true, updated_at: true, status: true });

export const UsageRecordCreate = UsageRecordInput;
export const UsageRecordPatch = UsageRecordInput.omit({ tenant_id: true }).partial();
export type UsageRecordCreate = z.infer<typeof UsageRecordCreate>;
export type UsageRecordPatch = z.infer<typeof UsageRecordPatch>;

const TRANSITIONS: Readonly<Record<UsageRecordStatus, readonly UsageRecordStatus[]>> = {
  open: ["closed", "invoiced"],
  closed: ["invoiced"],
  invoiced: [],
};

export function canTransition(from: UsageRecordStatus, to: UsageRecordStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: UsageRecordStatus, to: UsageRecordStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `usage-record: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: UsageRecordStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
