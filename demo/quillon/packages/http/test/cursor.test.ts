import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor } from "../src/cursor.js";

describe("cursor", () => {
  it("round-trips", () => {
    const c = { ts: "2026-11-02T10:00:00.000Z", id: "8b5d2f8e-0a5d-4f61-9a4c-2f6b8d8c1e10" };
    expect(decodeCursor(encodeCursor(c))).toEqual(c);
  });
  it("rejects garbage", () => {
    expect(() => decodeCursor("not-a-cursor")).toThrow(/invalid cursor/);
  });
});
