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
vi.mock("../src/repo/document.repo.js", () => ({ documentRepo: repo }));
vi.mock("@quillon/events", async (orig) => ({ ...(await orig<object>()), publish: vi.fn(), publisher: { publish: vi.fn() } }));

const { buildApp } = await import("../src/index.js");

const row = {"id": "369bf711-0191-47a8-b19f-b5a8aed6a25d", "owner_profile_id": "7881ee7f-25ad-49c1-af87-b39a87c3381d", "kind": "tax_certificate", "storage_key": "docs/369bf711-0191-47a8-b19f-b5a8aed6a25d.pdf", "sha256": "05c498adf0cdd22b26a456b60779c62e3f9dd0ee83789ad33d175623dcdce559", "size_bytes": 98, "status": "uploading", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"};
const auth = { authorization: `Bearer ${testToken({ scopes: ["documents:read", "documents:write", "documents:admin"] })}` };

describe("documents routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 for an unknown id", async () => {
    repo.get.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/documents/00000000-0000-4000-8000-000000000000", headers: auth });
    expect(res.statusCode).toBe(404);
  });

  it("returns the row", async () => {
    repo.get.mockResolvedValue(row);
    const res = await app.inject({ method: "GET", url: `/v1/documents/${row.id}`, headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(row.id);
  });

  it("replays a create with the same idempotency key", async () => {
    repo.findByIdempotencyKey.mockResolvedValue(row);
    const res = await app.inject({
      method: "POST",
      url: "/v1/documents",
      headers: { ...auth, "idempotency-key": "test-key-0001" },
      payload: {"owner_profile_id": "7881ee7f-25ad-49c1-af87-b39a87c3381d", "kind": "tax_certificate", "storage_key": "docs/369bf711-0191-47a8-b19f-b5a8aed6a25d.pdf", "sha256": "05c498adf0cdd22b26a456b60779c62e3f9dd0ee83789ad33d175623dcdce559", "size_bytes": 98},
    });
    expect([200, 201]).toContain(res.statusCode);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("requires a scope", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/documents" });
    expect(res.statusCode).toBe(401);
  });
  it("moves uploading -> available through the transitions endpoint", async () => {
    repo.get.mockResolvedValue({ ...row, status: "uploading" });
    repo.setStatus.mockResolvedValue({ ...row, status: "available" });
    const res = await app.inject({ method: "POST", url: `/v1/documents/${row.id}/transitions`, headers: auth, payload: { to: "available" } });
    expect(res.statusCode).toBe(200);
    expect(repo.setStatus).toHaveBeenCalledWith(row.id, "uploading", "available");
  });
});
