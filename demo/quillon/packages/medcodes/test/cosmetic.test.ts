import { expect, it } from "vitest";
import { isCosmetic } from "../src/cosmetic";

it("treats whitening-only diagnoses as cosmetic", () => {
  expect(isCosmetic(["K03.6"])).toBe(true);
  expect(isCosmetic(["K03.6", "K02.1"])).toBe(false);
  expect(isCosmetic([])).toBe(false);
});
