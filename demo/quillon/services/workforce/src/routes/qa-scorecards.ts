import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { QaScorecardCreate, QaScorecardPatch, QaScorecardStatus, assertTransition } from "../domain/qa-scorecard.js";
import { qaScorecardRepo } from "../repo/qa-scorecard.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  staff_member_id: z.string().uuid().optional(),
  call_record_id: z.string().uuid().optional(),
  status: z.enum(["draft", "submitted", "acknowledged"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await qaScorecardRepo.list({ staff_member_id: q.staff_member_id, call_record_id: q.call_record_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await qaScorecardRepo.get(ctx.params.id);
  if (!row) throw notFound("qa-scorecard", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await qaScorecardRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = QaScorecardCreate.parse(ctx.body);
  const row = await qaScorecardRepo.insert(input, key);
  ctx.emit("workforce.qa_scorecard.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await qaScorecardRepo.get(ctx.params.id);
  if (!current) throw notFound("qa-scorecard", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The qa-scorecard changed since you read it. Reload and retry.");
  }
  const patch = QaScorecardPatch.parse(ctx.body);
  const row = await qaScorecardRepo.update(current.id, patch);
  ctx.emit("workforce.qa_scorecard.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: QaScorecardStatus, expected: QaScorecardStatus.optional() }).parse(ctx.body);
  const row = await qaScorecardRepo.get(ctx.params.id);
  if (!row) throw notFound("qa-scorecard", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `qa-scorecard is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await qaScorecardRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("workforce.qa_scorecard.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("workforce", [
  { method: "GET", url: "/v1/qa-scorecards", scope: "workforce:read", handler: list },
  { method: "GET", url: "/v1/qa-scorecards/:id", scope: "workforce:read", handler: read },
  { method: "POST", url: "/v1/qa-scorecards", scope: "workforce:write", handler: create },
  { method: "PATCH", url: "/v1/qa-scorecards/:id", scope: "workforce:write", handler: update },
  { method: "POST", url: "/v1/qa-scorecards/:id/transitions", scope: "workforce:write", handler: transition },
]);
