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
vi.mock("../src/repo/policy.repo.js", () => ({ policyRepo: repo }));
vi.mock("@quillon/events", async (orig) => ({ ...(await orig<object>()), publish: vi.fn(), publisher: { publish: vi.fn() } }));

const { buildApp } = await import("../src/index.js");

const row = {"id": "6836dab6-fd65-4865-9e79-5f0689155587", "holder_profile_id": "e992957b-2125-4025-ba7a-6fe254e2a0fe", "product": "health_topup", "policy_number": "QP-185154-79", "starts_on": "2026-07-09", "ends_on": "2026-04-27", "premium_cents": 15256, "currency": "EUR", "status": "quoted", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"};
const auth = { authorization: `Bearer ${testToken({ scopes: ["insurance-policies:read", "insurance-policies:write", "insurance-policies:admin"] })}` };

describe("policies routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 for an unknown id", async () => {
    repo.get.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/policies/00000000-0000-4000-8000-000000000000", headers: auth });
    expect(res.statusCode).toBe(404);
  });

  it("returns the row", async () => {
    repo.get.mockResolvedValue(row);
    const res = await app.inject({ method: "GET", url: `/v1/policies/${row.id}`, headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(row.id);
  });

  it("replays a create with the same idempotency key", async () => {
    repo.findByIdempotencyKey.mockResolvedValue(row);
    const res = await app.inject({
      method: "POST",
      url: "/v1/policies",
      headers: { ...auth, "idempotency-key": "test-key-0001" },
      payload: {"holder_profile_id": "e992957b-2125-4025-ba7a-6fe254e2a0fe", "product": "health_topup", "policy_number": "QP-185154-79", "starts_on": "2026-07-09", "ends_on": "2026-04-27", "premium_cents": 15256, "currency": "EUR"},
    });
    expect([200, 201]).toContain(res.statusCode);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("requires a scope", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/policies" });
    expect(res.statusCode).toBe(401);
  });
  it("moves quoted -> active through the transitions endpoint", async () => {
    repo.get.mockResolvedValue({ ...row, status: "quoted" });
    repo.setStatus.mockResolvedValue({ ...row, status: "active" });
    const res = await app.inject({ method: "POST", url: `/v1/policies/${row.id}/transitions`, headers: auth, payload: { to: "active" } });
    expect(res.statusCode).toBe(200);
    expect(repo.setStatus).toHaveBeenCalledWith(row.id, "quoted", "active");
  });
});
