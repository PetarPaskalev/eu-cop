import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { ReferralCodeCreate, ReferralCodePatch, ReferralCodeStatus, assertTransition } from "../domain/referral-code.js";
import { referralCodeRepo } from "../repo/referral-code.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  profile_id: z.string().uuid().optional(),
  status: z.enum(["active", "exhausted", "expired"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await referralCodeRepo.list({ profile_id: q.profile_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await referralCodeRepo.get(ctx.params.id);
  if (!row) throw notFound("referral-code", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await referralCodeRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = ReferralCodeCreate.parse(ctx.body);
  const row = await referralCodeRepo.insert(input, key);
  ctx.emit("referrals.referral_code.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await referralCodeRepo.get(ctx.params.id);
  if (!current) throw notFound("referral-code", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The referral-code changed since you read it. Reload and retry.");
  }
  const patch = ReferralCodePatch.parse(ctx.body);
  const row = await referralCodeRepo.update(current.id, patch);
  ctx.emit("referrals.referral_code.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: ReferralCodeStatus, expected: ReferralCodeStatus.optional() }).parse(ctx.body);
  const row = await referralCodeRepo.get(ctx.params.id);
  if (!row) throw notFound("referral-code", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `referral-code is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await referralCodeRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("referrals.referral_code.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("referrals", [
  { method: "GET", url: "/v1/referral-codes", scope: "referrals:read", handler: list },
  { method: "GET", url: "/v1/referral-codes/:id", scope: "referrals:read", handler: read },
  { method: "POST", url: "/v1/referral-codes", scope: "referrals:write", handler: create },
  { method: "PATCH", url: "/v1/referral-codes/:id", scope: "referrals:write", handler: update },
  { method: "POST", url: "/v1/referral-codes/:id/transitions", scope: "referrals:write", handler: transition },
]);
