import { describe, expect, it } from "vitest";
import { add, allocate, bps, money } from "../src/index.js";

describe("money", () => {
  it("allocates without losing cents", () => {
    const parts = allocate(money(1000), 3);
    expect(parts.map((p) => p.cents)).toEqual([334, 333, 333]);
  });
  it("rounds basis points half-even", () => {
    expect(bps(money(250), 100).cents).toBe(2);
    expect(bps(money(350), 100).cents).toBe(4);
  });
  it("refuses to add different currencies", () => {
    expect(() => add(money(1, "EUR"), money(1, "GBP"))).toThrow(/currency mismatch/);
  });
});
