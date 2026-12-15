import { describe, expect, it } from "vitest";
import { withTestDb } from "@quillon/testing";
import { db, ConcurrencyError } from "@quillon/db";
import { ledgerAccountRepo } from "../src/repo/ledger-account.repo.js";

const input = {"code": "card_frozen", "name": "Name 42", "kind": "liability", "currency": "EUR"};

describe.runIf(process.env.QUILLON_DB_TESTS === "1")("ledger_accounts repository", () => {
  withTestDb({ migrationsDir: "../../db/migrations", truncate: ["ledger_accounts"] });

  it("round-trips an insert", async () => {
    const created = await ledgerAccountRepo.insert(input, "k-roundtrip");
    const loaded = await ledgerAccountRepo.get(created.id);
    expect(loaded).toMatchObject(input);
  });

  it("returns the same row for a repeated idempotency key", async () => {
    const a = await ledgerAccountRepo.insert(input, "k-idem");
    const b = await ledgerAccountRepo.findByIdempotencyKey("k-idem");
    expect(b?.id).toBe(a.id);
  });

  it("hides soft-deleted rows", async () => {
    const created = await ledgerAccountRepo.insert(input, "k-delete");
    expect(await ledgerAccountRepo.softDelete(created.id)).toBe(true);
    expect(await ledgerAccountRepo.get(created.id)).toBeNull();
    expect(await ledgerAccountRepo.softDelete(created.id)).toBe(false);
  });
  it("uses optimistic status updates", async () => {
    await db.transaction(async () => {
      const created = await ledgerAccountRepo.insert(input, "k-status");
      await ledgerAccountRepo.setStatus(created.id, "open", "closed");
      await expect(ledgerAccountRepo.setStatus(created.id, "open", "closed")).rejects.toThrow(ConcurrencyError);
    });
  });
});
