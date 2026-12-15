import { z } from "zod";
import { DomainError } from "@quillon/errors";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.

export const StatementExportStatus = z.enum(["queued", "ready", "expired", "failed"]);
export type StatementExportStatus = z.infer<typeof StatementExportStatus>;

export const StatementExport = z.object({
  id: z.string().uuid(),
  statement_id: z.string().uuid(),
  format: z.enum(["pdf", "csv", "camt053", "mt940"]),
  requested_at: z.string().datetime({ offset: true }),
  status: StatementExportStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type StatementExport = z.infer<typeof StatementExport>;

const StatementExportInput = StatementExport.omit({ id: true, created_at: true, updated_at: true, status: true });

export const StatementExportCreate = StatementExportInput;
export const StatementExportPatch = StatementExportInput.omit({ statement_id: true }).partial();
export type StatementExportCreate = z.infer<typeof StatementExportCreate>;
export type StatementExportPatch = z.infer<typeof StatementExportPatch>;

const TRANSITIONS: Readonly<Record<StatementExportStatus, readonly StatementExportStatus[]>> = {
  queued: ["ready", "expired", "failed"],
  ready: ["expired", "failed"],
  expired: [],
  failed: [],
};

export function canTransition(from: StatementExportStatus, to: StatementExportStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: StatementExportStatus, to: StatementExportStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `statement-export: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: StatementExportStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
