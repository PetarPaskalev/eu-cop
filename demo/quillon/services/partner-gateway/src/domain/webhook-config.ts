import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Keep field names aligned with openapi/partner-gateway.yaml — the contract tests diff both.

export const WebhookConfigStatus = z.enum(["active", "failing", "disabled"]);
export type WebhookConfigStatus = z.infer<typeof WebhookConfigStatus>;

export const WebhookConfig = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  url: z.string().url(),
  events: z.array(z.string()).max(64),
  signing_key_ref: z.string().trim().min(1).max(80),
  status: WebhookConfigStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type WebhookConfig = z.infer<typeof WebhookConfig>;

const WebhookConfigInput = WebhookConfig.omit({ id: true, created_at: true, updated_at: true, status: true });

export const WebhookConfigCreate = WebhookConfigInput;
export const WebhookConfigPatch = WebhookConfigInput.omit({ tenant_id: true }).partial();
export type WebhookConfigCreate = z.infer<typeof WebhookConfigCreate>;
export type WebhookConfigPatch = z.infer<typeof WebhookConfigPatch>;

const TRANSITIONS: Readonly<Record<WebhookConfigStatus, readonly WebhookConfigStatus[]>> = {
  active: ["failing", "disabled"],
  failing: ["disabled"],
  disabled: [],
};

export function canTransition(from: WebhookConfigStatus, to: WebhookConfigStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: WebhookConfigStatus, to: WebhookConfigStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `webhook-config: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: WebhookConfigStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** Shape returned to other services and the BFF; internal references stay inside this service. */
export function toPublic(row: WebhookConfig) {
  const { signing_key_ref, ...rest } = row;
  return rest;
}
