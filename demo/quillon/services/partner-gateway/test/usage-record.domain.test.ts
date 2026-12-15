import { describe, expect, it } from "vitest";
import { UsageRecord, UsageRecordCreate, UsageRecordPatch, canTransition, assertTransition, isTerminal } from "../src/domain/usage-record.js";

const valid = {"tenant_id": "7bdc2f78-432a-4415-9c0e-8517979ad8cb", "period": "2026-09", "api_calls": 114, "active_end_users": 26};

describe("usage-record domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(UsageRecordCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = UsageRecord.parse({"id": "4a78e050-5a0f-41b8-bd82-3be5be64b49d", "tenant_id": "7bdc2f78-432a-4415-9c0e-8517979ad8cb", "period": "2026-09", "api_calls": 114, "active_end_users": 26, "status": "open", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("4a78e050-5a0f-41b8-bd82-3be5be64b49d");
  });

  it("rejects period longer than 7 characters", () => {
    const r = UsageRecordCreate.safeParse({ ...valid, period: "x".repeat(8) });
    expect(r.success).toBe(false);
  });

  it("does not allow tenant_id to be patched", () => {
    const r = UsageRecordPatch.parse({ tenant_id: "7bdc2f78-432a-4415-9c0e-8517979ad8cb" });
    expect("tenant_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["open", "closed", true],
      ["closed", "invoiced", true],
      ["closed", "open", false],
      ["invoiced", "open", false],
      ["invoiced", "closed", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("open")).toBe(false);
      expect(isTerminal("closed")).toBe(false);
      expect(isTerminal("invoiced")).toBe(true);
    });
  });
});
