import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { EndorsementCreate, EndorsementPatch, EndorsementStatus, assertTransition } from "../domain/endorsement.js";
import { endorsementRepo } from "../repo/endorsement.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  policy_id: z.string().uuid().optional(),
  change_type: z.enum(["address", "coverage_add", "coverage_remove", "beneficiary"]).optional(),
  status: z.enum(["draft", "issued"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await endorsementRepo.list({ policy_id: q.policy_id, change_type: q.change_type, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await endorsementRepo.get(ctx.params.id);
  if (!row) throw notFound("endorsement", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await endorsementRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = EndorsementCreate.parse(ctx.body);
  const row = await endorsementRepo.insert(input, key);
  ctx.emit("insurance_policies.endorsement.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await endorsementRepo.get(ctx.params.id);
  if (!current) throw notFound("endorsement", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The endorsement changed since you read it. Reload and retry.");
  }
  const patch = EndorsementPatch.parse(ctx.body);
  const row = await endorsementRepo.update(current.id, patch);
  ctx.emit("insurance_policies.endorsement.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: EndorsementStatus, expected: EndorsementStatus.optional() }).parse(ctx.body);
  const row = await endorsementRepo.get(ctx.params.id);
  if (!row) throw notFound("endorsement", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `endorsement is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await endorsementRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("insurance_policies.endorsement.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("insurance-policies", [
  { method: "GET", url: "/v1/endorsements", scope: "insurance-policies:read", handler: list },
  { method: "GET", url: "/v1/endorsements/:id", scope: "insurance-policies:read", handler: read },
  { method: "POST", url: "/v1/endorsements", scope: "insurance-policies:write", handler: create },
  { method: "PATCH", url: "/v1/endorsements/:id", scope: "insurance-policies:write", handler: update },
  { method: "POST", url: "/v1/endorsements/:id/transitions", scope: "insurance-policies:write", handler: transition },
]);
