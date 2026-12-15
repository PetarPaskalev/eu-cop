import { z } from "zod";
import { defineRoutes, etagOf, type Handler } from "@quillon/http";
import { problem, notFound } from "@quillon/errors";
import { VaultCreate, VaultPatch, VaultStatus, assertTransition } from "../domain/vault.js";
import { vaultRepo } from "../repo/vault.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
const Query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  profile_id: z.string().uuid().optional(),
  status: z.enum(["open", "closing", "closed"]).optional(),
});

const list: Handler = async (ctx) => {
  const q = Query.parse(ctx.query);
  const page = await vaultRepo.list({ profile_id: q.profile_id, status: q.status }, { limit: q.limit, offset: q.offset });
  return { items: page.rows, limit: q.limit, offset: q.offset, has_more: page.last !== null };
};

const read: Handler<{ id: string }> = async (ctx) => {
  const row = await vaultRepo.get(ctx.params.id);
  if (!row) throw notFound("vault", ctx.params.id);
  ctx.header("etag", etagOf(row.updated_at));
  return row;
};

const create: Handler = async (ctx) => {
  const key = ctx.requireIdempotencyKey();
  const prior = await vaultRepo.findByIdempotencyKey(key);
  if (prior) return ctx.replay(prior);
  const input = VaultCreate.parse(ctx.body);
  const row = await vaultRepo.insert(input, key);
  ctx.emit("savings.vault.created", { id: row.id });
  ctx.status(201);
  return row;
};

const update: Handler<{ id: string }> = async (ctx) => {
  const ifMatch = ctx.headers["if-match"];
  const current = await vaultRepo.get(ctx.params.id);
  if (!current) throw notFound("vault", ctx.params.id);
  if (ifMatch && ifMatch !== etagOf(current.updated_at)) {
    throw problem(412, "precondition_failed", "The vault changed since you read it. Reload and retry.");
  }
  const patch = VaultPatch.parse(ctx.body);
  const row = await vaultRepo.update(current.id, patch);
  ctx.emit("savings.vault.updated", { id: current.id, fields: Object.keys(patch) });
  return row;
};
const transition: Handler<{ id: string }> = async (ctx) => {
  const body = z.object({ to: VaultStatus, expected: VaultStatus.optional() }).parse(ctx.body);
  const row = await vaultRepo.get(ctx.params.id);
  if (!row) throw notFound("vault", ctx.params.id);
  if (body.expected && body.expected !== row.status) {
    throw problem(409, "status_conflict", `vault is ${row.status}, expected ${body.expected}`);
  }
  assertTransition(row.status, body.to);
  const next = await vaultRepo.setStatus(row.id, row.status, body.to);
  ctx.emit("savings.vault.status_changed", { id: next.id, from: row.status, to: body.to });
  return next;
};

export default defineRoutes("savings", [
  { method: "GET", url: "/v1/vaults", scope: "savings:read", handler: list },
  { method: "GET", url: "/v1/vaults/:id", scope: "savings:read", handler: read },
  { method: "POST", url: "/v1/vaults", scope: "savings:write", handler: create },
  { method: "PATCH", url: "/v1/vaults/:id", scope: "savings:write", handler: update },
  { method: "POST", url: "/v1/vaults/:id/transitions", scope: "savings:write", handler: transition },
]);
