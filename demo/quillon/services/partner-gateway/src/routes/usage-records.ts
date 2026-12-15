import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { UsageRecordCreate, UsageRecordPatch, UsageRecordStatus, assertTransition } from "../domain/usage-record.js";
import { usageRecordRepo } from "../repo/usage-record.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  tenant_id: z.string().uuid().optional(),
  status: z.enum(["open", "closed", "invoiced"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await usageRecordRepo.list({ tenant_id: q.tenant_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await usageRecordRepo.get(ctx.params.id);
  if (!row) throw notFound("usage-record", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await usageRecordRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = UsageRecordCreate.parse(ctx.body);
  const row = await usageRecordRepo.insert(input, key);
  ctx.emit("partner_gateway.usage_record.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await usageRecordRepo.get(ctx.params.id);
  if (!current) throw notFound("usage-record", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The usage-record changed since you read it. Reload and retry.");
  }
  const patch = UsageRecordPatch.parse(ctx.body);
  const row = await usageRecordRepo.update(current.id, patch);
  ctx.emit("partner_gateway.usage_record.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: UsageRecordStatus, expected: UsageRecordStatus.optional() }).parse(ctx.body);
  const row = await usageRecordRepo.get(ctx.params.id);
  if (!row) throw notFound("usage-record", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `usage-record is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await usageRecordRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("partner_gateway.usage_record.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("partner-gateway", [
  { method: "GET", url: "/v1/usage-records", scope: "partner-gateway:read", handler: list },
  { method: "GET", url: "/v1/usage-records/:id", scope: "partner-gateway:read", handler: read },
  { method: "POST", url: "/v1/usage-records", scope: "partner-gateway:write", handler: create },
  { method: "PATCH", url: "/v1/usage-records/:id", scope: "partner-gateway:write", handler: update },
  { method: "POST", url: "/v1/usage-records/:id/transitions", scope: "partner-gateway:write", handler: transition },
]);
