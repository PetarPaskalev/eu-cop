import { describe, expect, it } from "vitest";
import { Vault, VaultCreate, VaultPatch, canTransition, assertTransition, isTerminal } from "../src/domain/vault.js";

const valid = {"profile_id": "f3bdb243-72ac-4dcb-b0ec-24f473c3ec26", "iban": null, "interest_bps": 2100, "opened_on": "2026-11-01"};

describe("vault domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(VaultCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = Vault.parse({"id": "6cfa1022-a0cd-4603-8010-eea1d3870e82", "profile_id": "f3bdb243-72ac-4dcb-b0ec-24f473c3ec26", "iban": null, "interest_bps": 2100, "opened_on": "2026-11-01", "status": "open", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("6cfa1022-a0cd-4603-8010-eea1d3870e82");
  });

  it("does not allow profile_id to be patched", () => {
    const r = VaultPatch.parse({ profile_id: "f3bdb243-72ac-4dcb-b0ec-24f473c3ec26" });
    expect("profile_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["open", "closing", true],
      ["closing", "closed", true],
      ["closing", "open", false],
      ["closed", "open", false],
      ["closed", "closing", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("open")).toBe(false);
      expect(isTerminal("closing")).toBe(false);
      expect(isTerminal("closed")).toBe(true);
    });
  });
});
