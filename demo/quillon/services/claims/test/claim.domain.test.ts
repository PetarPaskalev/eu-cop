import { describe, expect, it } from "vitest";
import { Claim, ClaimCreate, ClaimPatch, canTransition, assertTransition, isTerminal } from "../src/domain/claim.js";

const valid = {"policy_id": "09daec83-bc44-447a-9461-fc5a50d2ec4f", "claimant_profile_id": "166ea4f6-a295-4a42-acbe-55ac925511b2", "amount_cents": 16009, "currency": "EUR", "incident_on": "2026-03-06", "submitted_at": "2026-10-17T16:30:00Z", "channel": "app"};

describe("claim domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(ClaimCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = Claim.parse({"id": "bfdacfff-52f0-4b0a-b359-197fc8639b42", "policy_id": "09daec83-bc44-447a-9461-fc5a50d2ec4f", "claimant_profile_id": "166ea4f6-a295-4a42-acbe-55ac925511b2", "amount_cents": 16009, "currency": "EUR", "incident_on": "2026-03-06", "submitted_at": "2026-10-17T16:30:00Z", "channel": "app", "status": "submitted", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("bfdacfff-52f0-4b0a-b359-197fc8639b42");
  });

  it("rejects a negative amount_cents", () => {
    expect(ClaimCreate.safeParse({ ...valid, amount_cents: -1 }).success).toBe(false);
  });

  it("rejects an unknown channel", () => {
    expect(ClaimCreate.safeParse({ ...valid, channel: "unknown_value" }).success).toBe(false);
  });

  it("does not allow policy_id to be patched", () => {
    const r = ClaimPatch.parse({ policy_id: "09daec83-bc44-447a-9461-fc5a50d2ec4f" });
    expect("policy_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["submitted", "in_review", true],
      ["in_review", "info_requested", true],
      ["info_requested", "settled", true],
      ["submitted", "settled", false],
      ["in_review", "submitted", false],
      ["info_requested", "submitted", false],
      ["info_requested", "in_review", false],
      ["settled", "submitted", false],
      ["settled", "in_review", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("submitted")).toBe(false);
      expect(isTerminal("in_review")).toBe(false);
      expect(isTerminal("info_requested")).toBe(false);
      expect(isTerminal("settled")).toBe(true);
      expect(isTerminal("closed")).toBe(true);
    });
  });
});
