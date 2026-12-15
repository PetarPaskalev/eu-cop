import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { StaffMemberCreate, StaffMemberPatch, StaffMemberStatus, assertTransition } from "../domain/staff-member.js";
import { staffMemberRepo } from "../repo/staff-member.repo.js";

// Keep field names aligned with openapi/workforce.yaml — the contract tests diff both.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  site: z.enum(["leipzig", "rotterdam", "remote"]).optional(),
  status: z.enum(["onboarding", "active", "on_leave", "offboarded"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await staffMemberRepo.list({ site: q.site, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await staffMemberRepo.get(ctx.params.id);
  if (!row) throw notFound("staff-member", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await staffMemberRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = StaffMemberCreate.parse(ctx.body);
  const row = await staffMemberRepo.insert(input, key);
  ctx.emit("workforce.staff_member.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await staffMemberRepo.get(ctx.params.id);
  if (!current) throw notFound("staff-member", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The staff-member changed since you read it. Reload and retry.");
  }
  const patch = StaffMemberPatch.parse(ctx.body);
  const row = await staffMemberRepo.update(current.id, patch);
  ctx.emit("workforce.staff_member.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: StaffMemberStatus, expected: StaffMemberStatus.optional() }).parse(ctx.body);
  const row = await staffMemberRepo.get(ctx.params.id);
  if (!row) throw notFound("staff-member", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `staff-member is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await staffMemberRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("workforce.staff_member.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("workforce", [
  { method: "GET", url: "/v1/staff-members", scope: "workforce:read", handler: list },
  { method: "GET", url: "/v1/staff-members/:id", scope: "workforce:read", handler: read },
  { method: "POST", url: "/v1/staff-members", scope: "workforce:write", handler: create },
  { method: "PATCH", url: "/v1/staff-members/:id", scope: "workforce:write", handler: update },
  { method: "POST", url: "/v1/staff-members/:id/transitions", scope: "workforce:write", handler: transition },
]);
