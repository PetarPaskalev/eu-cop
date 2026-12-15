import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Money } from "../src/components/Money.js";

describe("<Money>", () => {
  it("formats cents in the given locale", () => {
    expect(renderToStaticMarkup(<Money cents={123456} currency="EUR" locale="de-DE" />)).toContain("1.234,56");
    expect(renderToStaticMarkup(<Money cents={-500} currency="EUR" locale="nl-NL" signed />)).toContain("q-money--negative");
  });
});
