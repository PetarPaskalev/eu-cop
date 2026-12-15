import { describe, expect, it } from "vitest";
import { DomainError, notFound, problem } from "../src/index.js";

describe("errors", () => {
  it("serialises as RFC 9457 problem details", () => {
    expect(problem(409, "status_conflict", "changed").toJSON()).toMatchObject({ status: 409, code: "status_conflict", title: "Conflict" });
  });
  it("maps domain errors to 422", () => {
    expect(new DomainError("invalid_transition", "x").status).toBe(422);
  });
  it("names the resource in not-found errors", () => {
    expect(notFound("card", "abc").toJSON()).toMatchObject({ resource: "card", status: 404 });
  });
});
