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
vi.mock("../src/repo/goal.repo.js", () => ({ goalRepo: repo }));
vi.mock("@quillon/events", async (orig) => ({ ...(await orig<object>()), publish: vi.fn(), publisher: { publish: vi.fn() } }));

const { buildApp } = await import("../src/index.js");

const row = {"id": "cb2ab737-ebbd-4efc-9ebb-efd78afd98e5", "profile_id": "114b131c-1a6b-464d-8743-854ca42f9e78", "name": "Name 88", "target_cents": 110252, "saved_cents": 175783, "currency": "EUR", "target_date": "2026-01-11", "status": "active", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"};
const auth = { authorization: `Bearer ${testToken({ scopes: ["savings:read", "savings:write", "savings:admin"] })}` };

describe("goals routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 for an unknown id", async () => {
    repo.get.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/goals/00000000-0000-4000-8000-000000000000", headers: auth });
    expect(res.statusCode).toBe(404);
  });

  it("returns the row", async () => {
    repo.get.mockResolvedValue(row);
    const res = await app.inject({ method: "GET", url: `/v1/goals/${row.id}`, headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(row.id);
  });

  it("replays a create with the same idempotency key", async () => {
    repo.findByIdempotencyKey.mockResolvedValue(row);
    const res = await app.inject({
      method: "POST",
      url: "/v1/goals",
      headers: { ...auth, "idempotency-key": "test-key-0001" },
      payload: {"profile_id": "114b131c-1a6b-464d-8743-854ca42f9e78", "name": "Name 88", "target_cents": 110252, "saved_cents": 175783, "currency": "EUR", "target_date": "2026-01-11"},
    });
    expect([200, 201]).toContain(res.statusCode);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("requires a scope", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/goals" });
    expect(res.statusCode).toBe(401);
  });
  it("moves active -> reached through the transitions endpoint", async () => {
    repo.get.mockResolvedValue({ ...row, status: "active" });
    repo.setStatus.mockResolvedValue({ ...row, status: "reached" });
    const res = await app.inject({ method: "POST", url: `/v1/goals/${row.id}/transitions`, headers: auth, payload: { to: "reached" } });
    expect(res.statusCode).toBe(200);
    expect(repo.setStatus).toHaveBeenCalledWith(row.id, "active", "reached");
  });
});
