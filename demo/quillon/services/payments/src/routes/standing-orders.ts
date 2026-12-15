import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { problem, notFound } from "@quillon/errors";
import { requireScope } from "@quillon/auth";
import { decodeCursor, encodeCursor } from "@quillon/http";
import { publish } from "@quillon/events";
import { StandingOrderCreate, StandingOrderPatch, StandingOrderStatus, assertTransition } from "../domain/standing-order.js";
import { standingOrderRepo } from "../repo/standing-order.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
const ListQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  source_account_id: z.string().uuid().optional(),
  beneficiary_id: z.string().uuid().optional(),
  interval: z.enum(["weekly", "monthly", "quarterly"]).optional(),
  status: z.enum(["active", "paused", "ended"]).optional(),
});

const TransitionBody = z.object({ to: StandingOrderStatus, reason: z.string().max(500).optional() });

const routes: FastifyPluginAsync = async (app) => {
  app.get("/v1/standing-orders", { preHandler: requireScope("payments:read") }, async (req) => {
    const q = ListQuery.parse(req.query);
    const page = await standingOrderRepo.list({ source_account_id: q.source_account_id, beneficiary_id: q.beneficiary_id, interval: q.interval, status: q.status }, { after: q.cursor ? decodeCursor(q.cursor) : undefined, limit: q.limit });
    return { items: page.rows, next_cursor: page.last ? encodeCursor(page.last) : null };
  });

  app.get<{ Params: { id: string } }>("/v1/standing-orders/:id", { preHandler: requireScope("payments:read") }, async (req) => {
    const row = await standingOrderRepo.get(req.params.id);
    if (!row) throw notFound("standing-order", req.params.id);
    return row;
  });

  app.post("/v1/standing-orders", { preHandler: requireScope("payments:write") }, async (req, reply) => {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) {
      throw problem(400, "idempotency_key_required", "Send an Idempotency-Key header with at least 8 characters.");
    }
    const existing = await standingOrderRepo.findByIdempotencyKey(key);
    if (existing) return reply.code(200).send(existing);
    const body = StandingOrderCreate.parse(req.body);
    const row = await standingOrderRepo.insert(body, key);
    await publish("payments.standing_order.created", { id: row.id, actor: req.principal.id });
    return reply.code(201).send(row);
  });

  app.patch<{ Params: { id: string } }>("/v1/standing-orders/:id", { preHandler: requireScope("payments:write") }, async (req) => {
    const patch = StandingOrderPatch.parse(req.body);
    if (Object.keys(patch).length === 0) throw problem(422, "empty_patch", "Nothing to update.");
    const row = await standingOrderRepo.update(req.params.id, patch);
    if (!row) throw notFound("standing-order", req.params.id);
    await publish("payments.standing_order.updated", { id: row.id, fields: Object.keys(patch), actor: req.principal.id });
    return row;
  });
  app.post<{ Params: { id: string } }>(
    "/v1/standing-orders/:id/transitions",
    { preHandler: requireScope("payments:write") },
    async (req) => {
      const { to, reason } = TransitionBody.parse(req.body);
      const current = await standingOrderRepo.get(req.params.id);
      if (!current) throw notFound("standing-order", req.params.id);
      assertTransition(current.status, to);
      const row = await standingOrderRepo.setStatus(req.params.id, current.status, to);
      await publish("payments.standing_order.status_changed", { id: row.id, from: current.status, to, reason: reason ?? null, actor: req.principal.id });
      return row;
    },
  );
  app.delete<{ Params: { id: string } }>("/v1/standing-orders/:id", { preHandler: requireScope("payments:admin") }, async (req, reply) => {
    const removed = await standingOrderRepo.softDelete(req.params.id);
    if (!removed) throw notFound("standing-order", req.params.id);
    await publish("payments.standing_order.deleted", { id: req.params.id, actor: req.principal.id });
    return reply.code(204).send();
  });
};

export default routes;
