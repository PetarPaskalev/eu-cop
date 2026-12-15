import { describe, expect, it } from "vitest";
import { WebhookConfig, WebhookConfigCreate, WebhookConfigPatch, canTransition, assertTransition, isTerminal } from "../src/domain/webhook-config.js";

const valid = {"tenant_id": "82c68017-aa4c-44ba-bf7c-7ea9e3ed17c9", "url": "https://hooks.partner-32.example/quillon", "events": ["statements", "write"], "signing_key_ref": "secretsmanager:quillon/partner-gateway/1"};

describe("webhook-config domain", () => {
  it("accepts a well-formed create payload", () => {
    expect(WebhookConfigCreate.safeParse(valid).success).toBe(true);
  });

  it("parses a stored row", () => {
    const parsed = WebhookConfig.parse({"id": "39116def-1510-47ef-9f35-8e66d6b375b0", "tenant_id": "82c68017-aa4c-44ba-bf7c-7ea9e3ed17c9", "url": "https://hooks.partner-32.example/quillon", "events": ["statements", "write"], "signing_key_ref": "secretsmanager:quillon/partner-gateway/1", "status": "active", "created_at": "2026-10-02T09:14:00Z", "updated_at": "2026-11-18T16:40:00Z"});
    expect(parsed.id).toBe("39116def-1510-47ef-9f35-8e66d6b375b0");
  });

  it("rejects signing_key_ref longer than 80 characters", () => {
    const r = WebhookConfigCreate.safeParse({ ...valid, signing_key_ref: "x".repeat(81) });
    expect(r.success).toBe(false);
  });

  it("does not allow tenant_id to be patched", () => {
    const r = WebhookConfigPatch.parse({ tenant_id: "82c68017-aa4c-44ba-bf7c-7ea9e3ed17c9" });
    expect("tenant_id" in r).toBe(false);
  });

  describe("transitions", () => {
    it.each([
      ["active", "failing", true],
      ["failing", "disabled", true],
      ["failing", "active", false],
      ["disabled", "active", false],
      ["disabled", "failing", false],
    ] as const)("%s -> %s allowed: %s", (from, to, allowed) => {
      expect(canTransition(from, to)).toBe(allowed);
      if (!allowed) expect(() => assertTransition(from, to)).toThrow(/not allowed/);
    });

    it("knows terminal states", () => {
      expect(isTerminal("active")).toBe(false);
      expect(isTerminal("failing")).toBe(false);
      expect(isTerminal("disabled")).toBe(true);
    });
  });
});
