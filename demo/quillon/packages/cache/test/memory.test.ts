import { describe, expect, it, vi } from "vitest";
import { memoryCache } from "../src/index.js";

describe("memoryCache", () => {
  it("loads once within the ttl", async () => {
    const c = memoryCache();
    const load = vi.fn().mockResolvedValue(42);
    expect(await c.wrap("k", 60, load)).toBe(42);
    expect(await c.wrap("k", 60, load)).toBe(42);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
