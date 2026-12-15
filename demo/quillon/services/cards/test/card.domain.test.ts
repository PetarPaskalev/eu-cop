import { describe, expect, it } from "vitest";
import { Card, CardCreate, CardPatch, canTransition, assertTransition, isTerminal } from "../src/domain/card.js";

const valid = {"account_id": "f34c3e20-74a5-4152-ba6f-2e272ecb4a1c", "product": "debit_virtual", "last4": "8794", "expiry_month": 12, "expiry_year": 2030, "network": "mastercard"};

describe("card domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(CardCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = Card.parse({"id": "ab7ee6b5-fee6-4674-8ffc-711e972f75d0", "account_id": "f34c3e20-74a5-4152-ba6f-2e272ecb4a1c", "product": "debit_virtual", "last4": "8794", "expiry_month": 12, "expiry_year": 2030, "network": "mastercard", "status": "ordered", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("ab7ee6b5-fee6-4674-8ffc-711e972f75d0");
  });

  it("rejects last4 longer than 4 characters", () => {
    const r = CardCreate.safeParse({ ...valid, last4: "x".repeat(5) });
    expect(r.success).toBe(false);
  });

  it("rejects an unknown product", () => {
    expect(CardCreate.safeParse({ ...valid, product: "unknown_value" }).success).toBe(false);
  });

  it("does not allow account_id to be patched", () => {
    const r = CardPatch.parse({ account_id: "f34c3e20-74a5-4152-ba6f-2e272ecb4a1c" });
    expect("account_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["ordered", "active", true],
      ["active", "frozen", true],
      ["frozen", "blocked", true],
      ["ordered", "blocked", false],
      ["active", "ordered", false],
      ["frozen", "ordered", false],
      ["frozen", "active", false],
      ["blocked", "ordered", false],
      ["blocked", "active", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("ordered")).toBe(false);
      expect(isTerminal("active")).toBe(false);
      expect(isTerminal("frozen")).toBe(false);
      expect(isTerminal("blocked")).toBe(true);
      expect(isTerminal("expired")).toBe(true);
    });
  });
});
