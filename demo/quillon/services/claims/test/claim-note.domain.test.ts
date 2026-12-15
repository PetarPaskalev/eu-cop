import { describe, expect, it } from "vitest";
import { ClaimNote, ClaimNoteCreate, ClaimNotePatch } from "../src/domain/claim-note.js";

const valid = {"claim_id": "a2e8c347-aeb4-4817-91fa-3a7d6c2b2667", "author_id": "e97c66b2-ea93-4264-a5d0-c4d88ce59bb6", "body": "Customer asked for an updated schedule.", "visibility": "customer"};

describe("claim-note domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(ClaimNoteCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = ClaimNote.parse({"id": "04ec8eb3-308b-44ac-9cb8-3fdcf36c64fc", "claim_id": "a2e8c347-aeb4-4817-91fa-3a7d6c2b2667", "author_id": "e97c66b2-ea93-4264-a5d0-c4d88ce59bb6", "body": "Customer asked for an updated schedule.", "visibility": "customer", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("04ec8eb3-308b-44ac-9cb8-3fdcf36c64fc");
  });

  it("rejects an unknown visibility", () => {
    expect(ClaimNoteCreate.safeParse({ ...valid, visibility: "unknown_value" }).success).toBe(false);
  });

  it("does not allow claim_id to be patched", () => {
    const r = ClaimNotePatch.parse({ claim_id: "a2e8c347-aeb4-4817-91fa-3a7d6c2b2667" });
    expect("claim_id" in r).toBe(false);
  });
});
