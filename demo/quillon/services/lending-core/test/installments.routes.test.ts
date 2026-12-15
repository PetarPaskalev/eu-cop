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
vi.mock("../src/repo/installment.repo.js", () => ({ installmentRepo: repo }));
vi.mock("@quillon/events", async (orig) => ({ ...(await orig<object>()), publish: vi.fn(), publisher: { publish: vi.fn() } }));

const { buildApp } = await import("../src/index.js");

const row = {"id": "d037fd8f-e181-44b4-a49f-9ba388f2607e", "plan_id": "67a32a2f-a8d6-483f-a1ea-38c62eba58a5", "sequence": 28, "due_on": "2026-07-15", "amount_cents": 28975, "paid_cents": 42938, "paid_at": "2026-10-15T13:31:00Z", "status": "scheduled", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"};
const auth = { authorization: `Bearer ${testToken({ scopes: ["lending-core:read", "lending-core:write", "lending-core:admin"] })}` };

describe("installments routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 for an unknown id", async () => {
    repo.get.mockResolvedValue(null);
    const res = await app.inject({ method: "GET", url: "/v1/installments/00000000-0000-4000-8000-000000000000", headers: auth });
    expect(res.statusCode).toBe(404);
  });

  it("returns the row", async () => {
    repo.get.mockResolvedValue(row);
    const res = await app.inject({ method: "GET", url: `/v1/installments/${row.id}`, headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(row.id);
  });

  it("replays a create with the same idempotency key", async () => {
    repo.findByIdempotencyKey.mockResolvedValue(row);
    const res = await app.inject({
      method: "POST",
      url: "/v1/installments",
      headers: { ...auth, "idempotency-key": "test-key-0001" },
      payload: {"plan_id": "67a32a2f-a8d6-483f-a1ea-38c62eba58a5", "sequence": 28, "due_on": "2026-07-15", "amount_cents": 28975, "paid_cents": 42938, "paid_at": "2026-10-15T13:31:00Z"},
    });
    expect([200, 201]).toContain(res.statusCode);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it("requires a scope", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/installments" });
    expect(res.statusCode).toBe(401);
  });
  it("moves scheduled -> due through the transitions endpoint", async () => {
    repo.get.mockResolvedValue({ ...row, status: "scheduled" });
    repo.setStatus.mockResolvedValue({ ...row, status: "due" });
    const res = await app.inject({ method: "POST", url: `/v1/installments/${row.id}/transitions`, headers: auth, payload: { to: "due" } });
    expect(res.statusCode).toBe(200);
    expect(repo.setStatus).toHaveBeenCalledWith(row.id, "scheduled", "due");
  });
  it("rejects scheduled -> late", async () => {
    repo.get.mockResolvedValue({ ...row, status: "scheduled" });
    const res = await app.inject({ method: "POST", url: `/v1/installments/${row.id}/transitions`, headers: auth, payload: { to: "late" } });
    expect(res.statusCode).toBe(422);
    expect(res.json().code).toBe("invalid_transition");
  });
});
