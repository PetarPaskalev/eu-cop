import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const ClaimNote = z.object({
  id: z.string().uuid(),
  claim_id: z.string().uuid(),
  author_id: z.string().uuid(),
  body: z.string().max(20_000),
  visibility: z.enum(["internal", "customer"]),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type ClaimNote = z.infer<typeof ClaimNote>;

const ClaimNoteInput = ClaimNote.omit({ id: true, created_at: true, updated_at: true });

export const ClaimNoteCreate = ClaimNoteInput;
export const ClaimNotePatch = ClaimNoteInput.omit({ claim_id: true, author_id: true }).partial();
export type ClaimNoteCreate = z.infer<typeof ClaimNoteCreate>;
export type ClaimNotePatch = z.infer<typeof ClaimNotePatch>;
