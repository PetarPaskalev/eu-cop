import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { WebhookConfigCreate, WebhookConfigPatch, WebhookConfigStatus, assertTransition } from "../domain/webhook-config.js";
import { webhookConfigRepo } from "../repo/webhook-config.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  tenant_id: z.string().uuid().optional(),
  status: z.enum(["active", "failing", "disabled"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await webhookConfigRepo.list({ tenant_id: q.tenant_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await webhookConfigRepo.get(ctx.params.id);
  if (!row) throw notFound("webhook-config", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await webhookConfigRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = WebhookConfigCreate.parse(ctx.body);
  const row = await webhookConfigRepo.insert(input, key);
  ctx.emit("partner_gateway.webhook_config.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await webhookConfigRepo.get(ctx.params.id);
  if (!current) throw notFound("webhook-config", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The webhook-config changed since you read it. Reload and retry.");
  }
  const patch = WebhookConfigPatch.parse(ctx.body);
  const row = await webhookConfigRepo.update(current.id, patch);
  ctx.emit("partner_gateway.webhook_config.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: WebhookConfigStatus, expected: WebhookConfigStatus.optional() }).parse(ctx.body);
  const row = await webhookConfigRepo.get(ctx.params.id);
  if (!row) throw notFound("webhook-config", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `webhook-config is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await webhookConfigRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("partner_gateway.webhook_config.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("partner-gateway", [
  { method: "GET", url: "/v1/webhook-configs", scope: "partner-gateway:read", handler: list },
  { method: "GET", url: "/v1/webhook-configs/:id", scope: "partner-gateway:read", handler: read },
  { method: "POST", url: "/v1/webhook-configs", scope: "partner-gateway:write", handler: create },
  { method: "PATCH", url: "/v1/webhook-configs/:id", scope: "partner-gateway:write", handler: update },
  { method: "POST", url: "/v1/webhook-configs/:id/transitions", scope: "partner-gateway:write", handler: transition },
]);
