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
vi.mock("../src/repo/macro.repo.js", () => ({ macroRepo: repo }));
vi.mock("@quillon/events", async (orig) => ({ ...(await orig<object>()), publish: vi.fn(), publisher: { publish: vi.fn() } }));

const { buildApp } = await import("../src/index.js");

const row = {"id": "559d1f40-4011-41b3-96ad-797a7b6e5d55", "title": "Title 26", "body": "Follow-up planned for next business day.", "locale": "nl", "status": "active", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"};
const auth = { authorization: `Bearer ${testToken({ scopes: ["support-desk:read", "support-desk:write", "support-desk:admin"] })}` };

describe("macros routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 for an unknown id", async () => {
    repo.get.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/macros/00000000-0000-4000-8000-000000000000", headers: auth });
    expect(res.statusCode).toBe(404);
  });

  it("returns the row", async () => {
    repo.get.mockResolvedValue(row);
    const res = await app.inject({ method: "GET", url: `/v1/macros/${row.id}`, headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(row.id);
  });

  it("replays a create with the same idempotency key", async () => {
    repo.findByIdempotencyKey.mockResolvedValue(row);
    const res = await app.inject({
      method: "POST",
      url: "/v1/macros",
      headers: { ...auth, "idempotency-key": "test-key-0001" },
      payload: {"title": "Title 26", "body": "Follow-up planned for next business day.", "locale": "nl"},
    });
    expect([200, 201]).toContain(res.statusCode);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("requires a scope", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/macros" });
    expect(res.statusCode).toBe(401);
  });
  it("moves active -> archived through the transitions endpoint", async () => {
    repo.get.mockResolvedValue({ ...row, status: "active" });
    repo.setStatus.mockResolvedValue({ ...row, status: "archived" });
    const res = await app.inject({ method: "POST", url: `/v1/macros/${row.id}/transitions`, headers: auth, payload: { to: "archived" } });
    expect(res.statusCode).toBe(200);
    expect(repo.setStatus).toHaveBeenCalledWith(row.id, "active", "archived");
  });
});
