import { describe, expect, it } from "vitest";
import { ReferralPayout, ReferralPayoutCreate, ReferralPayoutPatch, canTransition, assertTransition, isTerminal } from "../src/domain/referral-payout.js";

const valid = {"referral_code_id": "a00a0503-fba2-4402-9b89-aefd32185d66", "referee_profile_id": "e7bc322e-11b8-482f-ba3b-a5c17a6c583f", "amount_cents": 190019, "paid_at": "2026-02-28T10:31:00Z"};

describe("referral-payout domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(ReferralPayoutCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = ReferralPayout.parse({"id": "12bf1b59-d61b-494d-bf60-8ed47b1e892b", "referral_code_id": "a00a0503-fba2-4402-9b89-aefd32185d66", "referee_profile_id": "e7bc322e-11b8-482f-ba3b-a5c17a6c583f", "amount_cents": 190019, "paid_at": "2026-02-28T10:31:00Z", "status": "pending", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("12bf1b59-d61b-494d-bf60-8ed47b1e892b");
  });

  it("rejects a negative amount_cents", () => {
    expect(ReferralPayoutCreate.safeParse({ ...valid, amount_cents: -1 }).success).toBe(false);
  });

  it("does not allow referral_code_id to be patched", () => {
    const r = ReferralPayoutPatch.parse({ referral_code_id: "a00a0503-fba2-4402-9b89-aefd32185d66" });
    expect("referral_code_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["pending", "paid", true],
      ["paid", "clawed_back", true],
      ["paid", "pending", false],
      ["clawed_back", "pending", false],
      ["clawed_back", "paid", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("pending")).toBe(false);
      expect(isTerminal("paid")).toBe(false);
      expect(isTerminal("clawed_back")).toBe(true);
    });
  });
});
