import { expect, it } from "vitest";
import { isValidIban } from "../src/iban";

it("accepts valid IBANs", () => {
  expect(isValidIban("DE89 3704 0044 0532 0130 00")).toBe(true);
  expect(isValidIban("NL91ABNA0417164300")).toBe(true);
});

it("rejects wrong checksums", () => {
  expect(isValidIban("DE89 3704 0044 0532 0130 01")).toBe(false);
});
