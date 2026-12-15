import { describe, expect, it } from "vitest";
import { formatIban, isValidIban, maskIban } from "../src/index.js";

describe("iban", () => {
  it.each([
    ["DE89 3704 0044 0532 0130 00", true],
    ["NL91ABNA0417164300", true],
    ["DE89370400440532013001", false],
    ["NL91ABNA041716430", false],
  ])("%s valid=%s", (iban, ok) => {
    expect(isValidIban(iban)).toBe(ok);
  });
  it("formats and masks", () => {
    expect(formatIban("NL91ABNA0417164300")).toBe("NL91 ABNA 0417 1643 00");
    expect(maskIban("NL91ABNA0417164300")).toBe("NL91 •••• 4300");
  });
});
