import { describe, expect, it } from "vitest";
import { Invoice, InvoiceCreate, InvoicePatch, canTransition, assertTransition, isTerminal } from "../src/domain/invoice.js";

const valid = {"account_id": "51300cde-1bf3-410d-a369-a31f1e927c5f", "number": "QIN-2026-42719", "issued_on": "2026-05-14", "due_on": "2026-04-02", "net_cents": 221357, "vat_cents": 78546, "currency": "EUR"};

describe("invoice domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(InvoiceCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = Invoice.parse({"id": "9120d289-60fd-4371-a318-c327812efa95", "account_id": "51300cde-1bf3-410d-a369-a31f1e927c5f", "number": "QIN-2026-42719", "issued_on": "2026-05-14", "due_on": "2026-04-02", "net_cents": 221357, "vat_cents": 78546, "currency": "EUR", "status": "draft", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("9120d289-60fd-4371-a318-c327812efa95");
  });

  it("rejects number longer than 32 characters", () => {
    const r = InvoiceCreate.safeParse({ ...valid, number: "x".repeat(33) });
    expect(r.success).toBe(false);
  });

  it("rejects a negative net_cents", () => {
    expect(InvoiceCreate.safeParse({ ...valid, net_cents: -1 }).success).toBe(false);
  });

  it("rejects due_on before issued_on", () => {
    expect(InvoiceCreate.safeParse({ ...valid, issued_on: "2026-03-01", due_on: "2026-01-01" }).success).toBe(false);
  });

  it("does not allow account_id to be patched", () => {
    const r = InvoicePatch.parse({ account_id: "51300cde-1bf3-410d-a369-a31f1e927c5f" });
    expect("account_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["draft", "issued", true],
      ["issued", "paid", true],
      ["paid", "overdue", true],
      ["draft", "overdue", false],
      ["issued", "draft", false],
      ["paid", "draft", false],
      ["paid", "issued", false],
      ["overdue", "draft", false],
      ["overdue", "issued", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("draft")).toBe(false);
      expect(isTerminal("issued")).toBe(false);
      expect(isTerminal("paid")).toBe(false);
      expect(isTerminal("overdue")).toBe(true);
      expect(isTerminal("void")).toBe(true);
    });
  });
});
