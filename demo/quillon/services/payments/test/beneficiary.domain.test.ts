import { describe, expect, it } from "vitest";
import { Beneficiary, BeneficiaryCreate, BeneficiaryPatch, canTransition, assertTransition, isTerminal } from "../src/domain/beneficiary.js";

const valid = {"profile_id": "7330ff80-d80c-4f61-8352-207052a1b48a", "name": "Nina Braun", "iban": "DE29925160841445077217", "bic": null, "nickname": null, "name_check": "no_match"};

describe("beneficiary domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(BeneficiaryCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = Beneficiary.parse({"id": "dbb5e302-3139-470e-8db2-1b1db5e10662", "profile_id": "7330ff80-d80c-4f61-8352-207052a1b48a", "name": "Nina Braun", "iban": "DE29925160841445077217", "bic": null, "nickname": null, "name_check": "no_match", "status": "active", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("dbb5e302-3139-470e-8db2-1b1db5e10662");
  });

  it("rejects name longer than 140 characters", () => {
    const r = BeneficiaryCreate.safeParse({ ...valid, name: "x".repeat(141) });
    expect(r.success).toBe(false);
  });

  it("rejects an unknown name_check", () => {
    expect(BeneficiaryCreate.safeParse({ ...valid, name_check: "unknown_value" }).success).toBe(false);
  });

  it("does not allow profile_id to be patched", () => {
    const r = BeneficiaryPatch.parse({ profile_id: "7330ff80-d80c-4f61-8352-207052a1b48a" });
    expect("profile_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["active", "blocked", true],
      ["blocked", "deleted", true],
      ["blocked", "active", false],
      ["deleted", "active", false],
      ["deleted", "blocked", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("active")).toBe(false);
      expect(isTerminal("blocked")).toBe(false);
      expect(isTerminal("deleted")).toBe(true);
    });
  });
});
