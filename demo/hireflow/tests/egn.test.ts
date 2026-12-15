import { describe, expect, it } from "vitest";
import { egnBirthDate, isValidEgn } from "@/lib/validation/egn";

describe("EGN", () => {
  it("accepts a valid EGN", () => {
    expect(isValidEgn("7523169263")).toBe(true);
  });

  it("rejects a wrong checksum", () => {
    expect(isValidEgn("7523169264")).toBe(false);
  });

  it("decodes births after 2000 (month + 40)", () => {
    expect(egnBirthDate("0541010006")?.toISOString().slice(0, 10)).toBe("2005-01-01");
  });

  it("rejects impossible dates", () => {
    expect(egnBirthDate("7513329263")).toBeNull();
  });
});
