import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { testToken } from "@quillon/testing";

const repo = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  findByIdempotencyKey: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  setStatus: vi.fn(),
  softDelete: vi.fn(),
}));
vi.mock("../src/repo/verification-case.repo.js", () => ({ verificationCaseRepo: repo }));
vi.mock("@quillon/events", async (orig) => ({ ...(await orig<object>()), publish: vi.fn(), publisher: { publish: vi.fn() } }));

const { buildApp } = await import("../src/index.js");

const row = {"id": "1b2c7d99-fe0f-4086-ac63-2484b53e6ccd", "profile_id": "668d5f72-3f76-4ff0-9719-e2659ef4259a", "level": "enhanced", "opened_at": "2026-11-20T20:26:00Z", "closed_at": null, "reviewer_id": "12bf407c-9698-4193-a070-0d24a4e43f20", "status": "open", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"};
const auth = { authorization: `Bearer ${testToken({ scopes: ["identity:read", "identity:write", "identity:admin"] })}` };

describe("verification-cases routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 for an unknown id", async () => {
    repo.get.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/verification-cases/00000000-0000-4000-8000-000000000000", headers: auth });
    expect(res.statusCode).toBe(404);
  });

  it("returns the row", async () => {
    repo.get.mockResolvedValue(row);
    const res = await app.inject({ method: "GET", url: `/v1/verification-cases/${row.id}`, headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(row.id);
  });

  it("replays a create with the same idempotency key", async () => {
    repo.findByIdempotencyKey.mockResolvedValue(row);
    const res = await app.inject({
      method: "POST",
      url: "/v1/verification-cases",
      headers: { ...auth, "idempotency-key": "test-key-0001" },
      payload: {"profile_id": "668d5f72-3f76-4ff0-9719-e2659ef4259a", "level": "enhanced", "opened_at": "2026-11-20T20:26:00Z", "closed_at": null, "reviewer_id": "12bf407c-9698-4193-a070-0d24a4e43f20"},
    });
    expect([200, 201]).toContain(res.statusCode);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("requires a scope", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/verification-cases" });
    expect(res.statusCode).toBe(401);
  });
  it("moves open -> awaiting_customer through the transitions endpoint", async () => {
    repo.get.mockResolvedValue({ ...row, status: "open" });
    repo.setStatus.mockResolvedValue({ ...row, status: "awaiting_customer" });
    const res = await app.inject({ method: "POST", url: `/v1/verification-cases/${row.id}/transitions`, headers: auth, payload: { to: "awaiting_customer" } });
    expect(res.statusCode).toBe(200);
    expect(repo.setStatus).toHaveBeenCalledWith(row.id, "open", "awaiting_customer");
  });
  it("rejects open -> passed", async () => {
    repo.get.mockResolvedValue({ ...row, status: "open" });
    const res = await app.inject({ method: "POST", url: `/v1/verification-cases/${row.id}/transitions`, headers: auth, payload: { to: "passed" } });
    expect(res.statusCode).toBe(422);
    expect(res.json().code).toBe("invalid_transition");
  });
});
