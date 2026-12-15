import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { SlaPolicyCreate, SlaPolicyPatch, SlaPolicyStatus, assertTransition } from "../domain/sla-policy.js";
import { slaPolicyRepo } from "../repo/sla-policy.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await slaPolicyRepo.list({ priority: q.priority, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await slaPolicyRepo.get(ctx.params.id);
  if (!row) throw notFound("sla-policy", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await slaPolicyRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = SlaPolicyCreate.parse(ctx.body);
  const row = await slaPolicyRepo.insert(input, key);
  ctx.emit("support_desk.sla_policy.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await slaPolicyRepo.get(ctx.params.id);
  if (!current) throw notFound("sla-policy", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The sla-policy changed since you read it. Reload and retry.");
  }
  const patch = SlaPolicyPatch.parse(ctx.body);
  const row = await slaPolicyRepo.update(current.id, patch);
  ctx.emit("support_desk.sla_policy.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: SlaPolicyStatus, expected: SlaPolicyStatus.optional() }).parse(ctx.body);
  const row = await slaPolicyRepo.get(ctx.params.id);
  if (!row) throw notFound("sla-policy", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `sla-policy is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await slaPolicyRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("support_desk.sla_policy.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("support-desk", [
  { method: "GET", url: "/v1/sla-policies", scope: "support-desk:read", handler: list },
  { method: "GET", url: "/v1/sla-policies/:id", scope: "support-desk:read", handler: read },
  { method: "POST", url: "/v1/sla-policies", scope: "support-desk:write", handler: create },
  { method: "PATCH", url: "/v1/sla-policies/:id", scope: "support-desk:write", handler: update },
  { method: "POST", url: "/v1/sla-policies/:id/transitions", scope: "support-desk:write", handler: transition },
]);
