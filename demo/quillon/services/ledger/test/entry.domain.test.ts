import { describe, expect, it } from "vitest";
import { Entry, EntryCreate, EntryPatch } from "../src/domain/entry.js";

const valid = {"journal_id": "05a178ba-db19-406f-8755-1250b8dae371", "ledger_account_id": "44132dbc-a3f6-4d49-a8ea-d2b308a7ef0b", "direction": "credit", "amount_cents": 25881, "currency": "EUR", "booked_at": "2026-03-11T14:54:00Z", "value_date": "2026-01-28"};

describe("entry domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(EntryCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = Entry.parse({"id": "2f84bdb7-e0c4-4d70-a810-0c52b7f2c41b", "journal_id": "05a178ba-db19-406f-8755-1250b8dae371", "ledger_account_id": "44132dbc-a3f6-4d49-a8ea-d2b308a7ef0b", "direction": "credit", "amount_cents": 25881, "currency": "EUR", "booked_at": "2026-03-11T14:54:00Z", "value_date": "2026-01-28", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("2f84bdb7-e0c4-4d70-a810-0c52b7f2c41b");
  });

  it("rejects a negative amount_cents", () => {
    expect(EntryCreate.safeParse({ ...valid, amount_cents: -1 }).success).toBe(false);
  });

  it("rejects an unknown direction", () => {
    expect(EntryCreate.safeParse({ ...valid, direction: "unknown_value" }).success).toBe(false);
  });

  it("does not allow journal_id to be patched", () => {
    const r = EntryPatch.parse({ journal_id: "05a178ba-db19-406f-8755-1250b8dae371" });
    expect("journal_id" in r).toBe(false);
  });
});
