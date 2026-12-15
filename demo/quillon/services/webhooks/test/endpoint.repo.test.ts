import { describe, expect, it } from "vitest";
import { withTestDb } from "@quillon/testing";
import { db, ConcurrencyError } from "@quillon/db";
import { endpointRepo } from "../src/repo/endpoint.repo.js";

const input = {"owner_tenant_id": "ef4601fe-6eca-4657-a052-4ec5e89a3d0c", "url": "https://hooks.partner-38.example/quillon", "secret_ref": "secretsmanager:quillon/webhooks/9", "event_types": ["read", "cards"]};

describe.runIf(process.env.QUILLON_DB_TESTS === "1")("endpoints repository", () => {
  withTestDb({ migrationsDir: "../../db/migrations", truncate: ["endpoints"] });

  it("round-trips an insert", async () => {
    const created = await endpointRepo.insert(input, "k-roundtrip");
    const loaded = await endpointRepo.get(created.id);
    expect(loaded).toMatchObject(input);
  });

  it("returns the same row for a repeated idempotency key", async () => {
    const a = await endpointRepo.insert(input, "k-idem");
    const b = await endpointRepo.findByIdempotencyKey("k-idem");
    expect(b?.id).toBe(a.id);
  });

  it("hides soft-deleted rows", async () => {
    const created = await endpointRepo.insert(input, "k-delete");
    expect(await endpointRepo.softDelete(created.id)).toBe(true);
    expect(await endpointRepo.get(created.id)).toBeNull();
    expect(await endpointRepo.softDelete(created.id)).toBe(false);
  });
  it("filters by owner_tenant_id", async () => {
    await db.transaction(async (tx) => {
      await endpointRepo.insert(input, "k-filter-a", tx);
      await endpointRepo.insert({ ...input, owner_tenant_id: "e736578c-483f-49d6-af57-2e3ffe1037e6" }, "k-filter-b", tx);
      const page = await endpointRepo.list({ owner_tenant_id: input.owner_tenant_id }, { limit: 10 }, tx);
      expect(page.rows.every((r) => r.owner_tenant_id === input.owner_tenant_id)).toBe(true);
    });
  });
  it("uses optimistic status updates", async () => {
    await db.transaction(async (tx) => {
      const created = await endpointRepo.insert(input, "k-status", tx);
      await endpointRepo.setStatus(created.id, "active", "paused", tx);
      await expect(endpointRepo.setStatus(created.id, "active", "paused", tx)).rejects.toThrow(ConcurrencyError);
    });
  });
});
