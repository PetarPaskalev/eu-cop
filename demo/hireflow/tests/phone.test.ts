import { describe, expect, it } from "vitest";
import { isValidMobile, normalizePhone } from "@/lib/validation/phone";

describe("phone validation", () => {
  it("normalises Dutch numbers", () => {
    expect(normalizePhone("06 1234 5678", "NL")).toBe("+31612345678");
    expect(isValidMobile("06-12345678", "NL")).toBe(true);
  });

  it("validates Bulgarian mobiles (+359)", () => {
    expect(isValidMobile("+359 88 123 4567", "BG")).toBe(true);
    expect(isValidMobile("0888 123 456", "BG")).toBe(true);
    expect(isValidMobile("+359 2 981 1234", "BG")).toBe(false); // Sofia landline
  });

  it("accepts any supported market when no country is given", () => {
    expect(isValidMobile("+31612345678")).toBe(true);
    expect(isValidMobile("+359898765432")).toBe(true);
    expect(isValidMobile("+4915112345678")).toBe(false);
  });
});
