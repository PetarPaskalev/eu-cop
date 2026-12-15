import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { DeliveryCreate, DeliveryPatch, DeliveryStatus, assertTransition } from "../domain/delivery.js";
import { deliveryRepo } from "../repo/delivery.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  channel_id: z.string().uuid().optional(),
  profile_id: z.string().uuid().optional(),
  status: z.enum(["queued", "sent", "delivered", "bounced", "failed"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await deliveryRepo.list({ channel_id: q.channel_id, profile_id: q.profile_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await deliveryRepo.get(ctx.params.id);
  if (!row) throw notFound("delivery", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await deliveryRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = DeliveryCreate.parse(ctx.body);
  const row = await deliveryRepo.insert(input, key);
  ctx.emit("notifications.delivery.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await deliveryRepo.get(ctx.params.id);
  if (!current) throw notFound("delivery", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The delivery changed since you read it. Reload and retry.");
  }
  const patch = DeliveryPatch.parse(ctx.body);
  const row = await deliveryRepo.update(current.id, patch);
  ctx.emit("notifications.delivery.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: DeliveryStatus, expected: DeliveryStatus.optional() }).parse(ctx.body);
  const row = await deliveryRepo.get(ctx.params.id);
  if (!row) throw notFound("delivery", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `delivery is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await deliveryRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("notifications.delivery.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("notifications", [
  { method: "GET", url: "/v1/deliveries", scope: "notifications:read", handler: list },
  { method: "GET", url: "/v1/deliveries/:id", scope: "notifications:read", handler: read },
  { method: "POST", url: "/v1/deliveries", scope: "notifications:write", handler: create },
  { method: "PATCH", url: "/v1/deliveries/:id", scope: "notifications:write", handler: update },
  { method: "POST", url: "/v1/deliveries/:id/transitions", scope: "notifications:write", handler: transition },
]);
