import { describe, expect, it, vi } from "vitest";
import { testToken } from "@quillon/testing";

vi.mock("../src/clients.js", async () => {
  const ok = { get: vi.fn().mockResolvedValue({ items: [{ id: "a" }] }) };
  const down = { get: vi.fn().mockRejectedValue(new Error("ECONNRESET")) };
  return { ledger: down, payments: ok, statements: ok };
});

const { buildApp } = await import("../src/index.js");

describe("GET /bff/v1/account-overview", () => {
  it("marks the response partial when a downstream service fails", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/bff/v1/account-overview", headers: { authorization: `Bearer ${testToken({ scopes: ["app:read"] })}` } });
    expect(res.statusCode).toBe(200);
    expect(res.json().partial).toBe(true);
    await app.close();
  });
});
