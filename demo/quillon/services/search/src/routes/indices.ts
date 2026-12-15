import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { IndexCreate, IndexPatch, IndexStatus, assertTransition } from "../domain/index.js";
import { indexRepo } from "../repo/index.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  status: z.enum(["building", "live", "retired"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await indexRepo.list({ status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await indexRepo.get(ctx.params.id);
  if (!row) throw notFound("index", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await indexRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = IndexCreate.parse(ctx.body);
  const row = await indexRepo.insert(input, key);
  ctx.emit("search.index.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await indexRepo.get(ctx.params.id);
  if (!current) throw notFound("index", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The index changed since you read it. Reload and retry.");
  }
  const patch = IndexPatch.parse(ctx.body);
  const row = await indexRepo.update(current.id, patch);
  ctx.emit("search.index.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: IndexStatus, expected: IndexStatus.optional() }).parse(ctx.body);
  const row = await indexRepo.get(ctx.params.id);
  if (!row) throw notFound("index", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `index is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await indexRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("search.index.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("search", [
  { method: "GET", url: "/v1/indices", scope: "search:read", handler: list },
  { method: "GET", url: "/v1/indices/:id", scope: "search:read", handler: read },
  { method: "POST", url: "/v1/indices", scope: "search:write", handler: create },
  { method: "PATCH", url: "/v1/indices/:id", scope: "search:write", handler: update },
  { method: "POST", url: "/v1/indices/:id/transitions", scope: "search:write", handler: transition },
]);
