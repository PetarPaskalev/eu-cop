import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { ReferralPayoutCreate, ReferralPayoutPatch, ReferralPayoutStatus, assertTransition } from "../domain/referral-payout.js";
import { referralPayoutRepo } from "../repo/referral-payout.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  referral_code_id: z.string().uuid().optional(),
  referee_profile_id: z.string().uuid().optional(),
  status: z.enum(["pending", "paid", "clawed_back"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await referralPayoutRepo.list({ referral_code_id: q.referral_code_id, referee_profile_id: q.referee_profile_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await referralPayoutRepo.get(ctx.params.id);
  if (!row) throw notFound("referral-payout", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await referralPayoutRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = ReferralPayoutCreate.parse(ctx.body);
  const row = await referralPayoutRepo.insert(input, key);
  ctx.emit("referrals.referral_payout.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await referralPayoutRepo.get(ctx.params.id);
  if (!current) throw notFound("referral-payout", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The referral-payout changed since you read it. Reload and retry.");
  }
  const patch = ReferralPayoutPatch.parse(ctx.body);
  const row = await referralPayoutRepo.update(current.id, patch);
  ctx.emit("referrals.referral_payout.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: ReferralPayoutStatus, expected: ReferralPayoutStatus.optional() }).parse(ctx.body);
  const row = await referralPayoutRepo.get(ctx.params.id);
  if (!row) throw notFound("referral-payout", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `referral-payout is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await referralPayoutRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("referrals.referral_payout.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("referrals", [
  { method: "GET", url: "/v1/referral-payouts", scope: "referrals:read", handler: list },
  { method: "GET", url: "/v1/referral-payouts/:id", scope: "referrals:read", handler: read },
  { method: "POST", url: "/v1/referral-payouts", scope: "referrals:write", handler: create },
  { method: "PATCH", url: "/v1/referral-payouts/:id", scope: "referrals:write", handler: update },
  { method: "POST", url: "/v1/referral-payouts/:id/transitions", scope: "referrals:write", handler: transition },
]);
