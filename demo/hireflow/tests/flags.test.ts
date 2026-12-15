import { describe, expect, it } from "vitest";
import { isEnabled } from "@/lib/flags";

describe("feature flags", () => {
  it("respects plan restrictions", () => {
    expect(isEnabled("asyncVideoInterviews", { plan: "starter", flags: {} })).toBe(false);
    expect(isEnabled("asyncVideoInterviews", { plan: "scale", flags: {} })).toBe(true);
  });

  it("lets a workspace switch a flag off but not on", () => {
    expect(isEnabled("jobAdAssistant", { plan: "scale", flags: { jobAdAssistant: false } })).toBe(false);
    expect(isEnabled("jobAdAssistant", { plan: "scale", flags: { jobAdAssistant: true } })).toBe(true);
    expect(isEnabled("atsExport", { plan: "starter", flags: { atsExport: true } })).toBe(false);
  });
});
