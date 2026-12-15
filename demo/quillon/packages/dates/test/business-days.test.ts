import { describe, expect, it } from "vitest";
import { addBusinessDays, ageingBucket, isBusinessDay, nextBusinessDay } from "../src/business-days.js";
import { addMonths } from "../src/index.js";

describe("business days", () => {
  it("skips weekends and TARGET holidays", () => {
    expect(isBusinessDay("2026-12-25")).toBe(false);
    expect(nextBusinessDay("2026-12-25")).toBe("2026-12-28");
    expect(addBusinessDays("2026-04-02", 1)).toBe("2026-04-07");
  });
  it("clamps month ends", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  });
  it("buckets receivables", () => {
    expect(ageingBucket("2026-10-01", "2026-11-15")).toBe("31-60");
  });
});
