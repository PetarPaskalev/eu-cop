import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { problem, notFound } from "@quillon/errors";
import { requireScope } from "@quillon/auth";
import { decodeCursor, encodeCursor } from "@quillon/http";
import { publish } from "@quillon/events";
import { NamespaceCreate, NamespacePatch, NamespaceStatus, assertTransition } from "../domain/namespace.js";
import { namespaceRepo } from "../repo/namespace.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
const ListQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  status: z.enum(["active", "frozen", "deleted"]).optional(),
});

const TransitionBody = z.object({ to: NamespaceStatus, reason: z.string().max(500).optional() });

const routes: FastifyPluginAsync = async (app) => {
  app.get("/v1/namespaces", { preHandler: requireScope("memory:read") }, async (req) => {
    const q = ListQuery.parse(req.query);
    const page = await namespaceRepo.list({ status: q.status }, { after: q.cursor ? decodeCursor(q.cursor) : undefined, limit: q.limit });
    return { items: page.rows, next_cursor: page.last ? encodeCursor(page.last) : null };
  });

  app.get<{ Params: { id: string } }>("/v1/namespaces/:id", { preHandler: requireScope("memory:read") }, async (req) => {
    const row = await namespaceRepo.get(req.params.id);
    if (!row) throw notFound("namespace", req.params.id);
    return row;
  });

  app.post("/v1/namespaces", { preHandler: requireScope("memory:write") }, async (req, reply) => {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) {
      throw problem(400, "idempotency_key_required", "Send an Idempotency-Key header with at least 8 characters.");
    }
    const existing = await namespaceRepo.findByIdempotencyKey(key);
    if (existing) return reply.code(200).send(existing);
    const body = NamespaceCreate.parse(req.body);
    const row = await namespaceRepo.insert(body, key);
    await publish("memory.namespace.created", { id: row.id, actor: req.principal.id });
    return reply.code(201).send(row);
  });

  app.patch<{ Params: { id: string } }>("/v1/namespaces/:id", { preHandler: requireScope("memory:write") }, async (req) => {
    const patch = NamespacePatch.parse(req.body);
    if (Object.keys(patch).length === 0) throw problem(422, "empty_patch", "Nothing to update.");
    const row = await namespaceRepo.update(req.params.id, patch);
    if (!row) throw notFound("namespace", req.params.id);
    await publish("memory.namespace.updated", { id: row.id, fields: Object.keys(patch), actor: req.principal.id });
    return row;
  });
  app.post<{ Params: { id: string } }>(
    "/v1/namespaces/:id/transitions",
    { preHandler: requireScope("memory:write") },
    async (req) => {
      const { to, reason } = TransitionBody.parse(req.body);
      const current = await namespaceRepo.get(req.params.id);
      if (!current) throw notFound("namespace", req.params.id);
      assertTransition(current.status, to);
      const row = await namespaceRepo.setStatus(req.params.id, current.status, to);
      await publish("memory.namespace.status_changed", { id: row.id, from: current.status, to, reason: reason ?? null, actor: req.principal.id });
      return row;
    },
  );
  app.delete<{ Params: { id: string } }>("/v1/namespaces/:id", { preHandler: requireScope("memory:admin") }, async (req, reply) => {
    const removed = await namespaceRepo.softDelete(req.params.id);
    if (!removed) throw notFound("namespace", req.params.id);
    await publish("memory.namespace.deleted", { id: req.params.id, actor: req.principal.id });
    return reply.code(204).send();
  });
};

export default routes;
