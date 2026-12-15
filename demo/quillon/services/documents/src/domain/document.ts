import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const DocumentStatus = z.enum(["uploading", "available", "archived"]);
export type DocumentStatus = z.infer<typeof DocumentStatus>;

export const Document = z.object({
  id: z.string().uuid(),
  owner_profile_id: z.string().uuid(),
  kind: z.enum(["statement", "policy_schedule", "tax_certificate", "contract"]),
  storage_key: z.string().trim().min(1).max(200),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  size_bytes: z.number().int().nonnegative(),
  status: DocumentStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Document = z.infer<typeof Document>;

const DocumentInput = Document.omit({ id: true, created_at: true, updated_at: true, status: true });

export const DocumentCreate = DocumentInput;
export const DocumentPatch = DocumentInput.omit({ owner_profile_id: true }).partial();
export type DocumentCreate = z.infer<typeof DocumentCreate>;
export type DocumentPatch = z.infer<typeof DocumentPatch>;

const TRANSITIONS: Readonly<Record<DocumentStatus, readonly DocumentStatus[]>> = {
  uploading: ["available", "archived"],
  available: ["archived"],
  archived: [],
};

export function canTransition(from: DocumentStatus, to: DocumentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: DocumentStatus, to: DocumentStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `document: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: DocumentStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
