import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { InterestAccrualCreate, InterestAccrualPatch } from "../domain/interest-accrual.js";
import { interestAccrualRepo } from "../repo/interest-accrual.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  vault_id: z.string().uuid().optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await interestAccrualRepo.list({ vault_id: q.vault_id }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await interestAccrualRepo.get(ctx.params.id);
  if (!row) throw notFound("interest-accrual", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await interestAccrualRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = InterestAccrualCreate.parse(ctx.body);
  const row = await interestAccrualRepo.insert(input, key);
  ctx.emit("savings.interest_accrual.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await interestAccrualRepo.get(ctx.params.id);
  if (!current) throw notFound("interest-accrual", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The interest-accrual changed since you read it. Reload and retry.");
  }
  const patch = InterestAccrualPatch.parse(ctx.body);
  const row = await interestAccrualRepo.update(current.id, patch);
  ctx.emit("savings.interest_accrual.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};

export default defineRoutes("savings", [
  { method: "GET", url: "/v1/interest-accruals", scope: "savings:read", handler: list },
  { method: "GET", url: "/v1/interest-accruals/:id", scope: "savings:read", handler: read },
  { method: "POST", url: "/v1/interest-accruals", scope: "savings:write", handler: create },
  { method: "PATCH", url: "/v1/interest-accruals/:id", scope: "savings:write", handler: update },
]);
