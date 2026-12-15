import { describe, expect, it } from "vitest";
import { QaScorecard, QaScorecardCreate, QaScorecardPatch, canTransition, assertTransition, isTerminal } from "../src/domain/qa-scorecard.js";

const valid = {"staff_member_id": "d9df920e-1f2d-49b7-9744-04ecdb5b167d", "call_record_id": "d282ebd0-d800-43d3-9187-c83a43779029", "reviewer_id": "558a2302-7dcf-4582-821b-7a7bdb4b36d7", "greeting_followed": false, "identity_verified": true, "resolution_correct": false, "script_adherence_pct": 70, "notes": "Follow-up planned for next business day."};

describe("qa-scorecard domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(QaScorecardCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = QaScorecard.parse({"id": "86b83c78-b178-4d60-be75-387419bbb369", "staff_member_id": "d9df920e-1f2d-49b7-9744-04ecdb5b167d", "call_record_id": "d282ebd0-d800-43d3-9187-c83a43779029", "reviewer_id": "558a2302-7dcf-4582-821b-7a7bdb4b36d7", "greeting_followed": false, "identity_verified": true, "resolution_correct": false, "script_adherence_pct": 70, "notes": "Follow-up planned for next business day.", "status": "draft", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("86b83c78-b178-4d60-be75-387419bbb369");
  });

  it("does not allow staff_member_id to be patched", () => {
    const r = QaScorecardPatch.parse({ staff_member_id: "d9df920e-1f2d-49b7-9744-04ecdb5b167d" });
    expect("staff_member_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["draft", "submitted", true],
      ["submitted", "acknowledged", true],
      ["submitted", "draft", false],
      ["acknowledged", "draft", false],
      ["acknowledged", "submitted", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("draft")).toBe(false);
      expect(isTerminal("submitted")).toBe(false);
      expect(isTerminal("acknowledged")).toBe(true);
    });
  });
});
