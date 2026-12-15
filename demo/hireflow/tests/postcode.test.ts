import { describe, expect, it } from "vitest";
import { isValidNlPostcode, normalizeNlPostcode } from "@/lib/validation/postcode";

describe("Dutch postcode", () => {
  it.each(["1017 EK", "1017ek", "3511 AB", "9999 ZZ"])("accepts %s", (p) => {
    expect(isValidNlPostcode(p)).toBe(true);
  });

  it.each(["0123 AB", "1017 SA", "1017 SS", "10170 EK", "1017"])("rejects %s", (p) => {
    expect(isValidNlPostcode(p)).toBe(false);
  });

  it("normalises spacing and case", () => {
    expect(normalizeNlPostcode(" 1017ek ")).toBe("1017 EK");
  });
});
