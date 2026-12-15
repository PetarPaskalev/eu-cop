import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { problem, notFound } from "@quillon/errors";
import { requireScope } from "@quillon/auth";
import { decodeCursor, encodeCursor } from "@quillon/http";
import { publish } from "@quillon/events";
import { JobCreate, JobPatch } from "../domain/job.js";
import { jobRepo } from "../repo/job.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
const ListQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),

});

const routes: FastifyPluginAsync = async (app) => {
  app.get("/v1/jobs", { preHandler: requireScope("scheduler:read") }, async (req) => {
    const q = ListQuery.parse(req.query);
    const page = await jobRepo.list({  }, { after: q.cursor ? decodeCursor(q.cursor) : undefined, limit: q.limit });
    return { items: page.rows, next_cursor: page.last ? encodeCursor(page.last) : null };
  });

  app.get<{ Params: { id: string } }>("/v1/jobs/:id", { preHandler: requireScope("scheduler:read") }, async (req) => {
    const row = await jobRepo.get(req.params.id);
    if (!row) throw notFound("job", req.params.id);
    return row;
  });

  app.post("/v1/jobs", { preHandler: requireScope("scheduler:write") }, async (req, reply) => {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) {
      throw problem(400, "idempotency_key_required", "Send an Idempotency-Key header with at least 8 characters.");
    }
    const existing = await jobRepo.findByIdempotencyKey(key);
    if (existing) return reply.code(200).send(existing);
    const body = JobCreate.parse(req.body);
    const row = await jobRepo.insert(body, key);
    await publish("scheduler.job.created", { id: row.id, actor: req.principal.id });
    return reply.code(201).send(row);
  });

  app.patch<{ Params: { id: string } }>("/v1/jobs/:id", { preHandler: requireScope("scheduler:write") }, async (req) => {
    const patch = JobPatch.parse(req.body);
    if (Object.keys(patch).length === 0) throw problem(422, "empty_patch", "Nothing to update.");
    const row = await jobRepo.update(req.params.id, patch);
    if (!row) throw notFound("job", req.params.id);
    await publish("scheduler.job.updated", { id: row.id, fields: Object.keys(patch), actor: req.principal.id });
    return row;
  });
  app.delete<{ Params: { id: string } }>("/v1/jobs/:id", { preHandler: requireScope("scheduler:admin") }, async (req, reply) => {
    const removed = await jobRepo.softDelete(req.params.id);
    if (!removed) throw notFound("job", req.params.id);
    await publish("scheduler.job.deleted", { id: req.params.id, actor: req.principal.id });
    return reply.code(204).send();
  });
};

export default routes;
