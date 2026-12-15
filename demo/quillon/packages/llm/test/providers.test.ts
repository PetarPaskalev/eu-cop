import { expect, it } from "vitest";
import { providerFor, providers } from "../src/providers";

it("falls back to the default provider", () => {
  expect(providerFor(undefined).id).toBe("northwind");
  expect(providerFor("nope").id).toBe("northwind");
});

it("keeps Verifier on EU inference", () => {
  expect(providers["mistral-eu"].region.startsWith("eu-")).toBe(true);
});
