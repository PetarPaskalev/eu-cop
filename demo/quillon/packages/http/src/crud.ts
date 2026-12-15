import type { FastifyPluginAsync } from "fastify";
import { z, type ZodTypeAny } from "zod";
import { requireScope } from "@quillon/auth";
import { problem, notFound } from "@quillon/errors";
import { publish } from "@quillon/events";
import { decodeCursor, encodeCursor } from "./cursor.js";

interface CrudRepo<T> {
  list(filter: Record<string, unknown>, page: { limit?: number; after?: { ts: string; id: string } }): Promise<{ rows: T[]; last: { ts: string; id: string } | null }>;
  get(id: string): Promise<T | null>;
  findByIdempotencyKey(key: string): Promise<T | null>;
  insert(input: never, key: string | null): Promise<T>;
  update(id: string, patch: never): Promise<T | null>;
  setStatus(id: string, from: string, to: string): Promise<T>;
  softDelete(id: string): Promise<boolean>;
}

export interface CrudOptions<T extends { id: string; status?: string }> {
  service: string;
  resource: string;
  repo: CrudRepo<T>;
  create: ZodTypeAny;
  patch: ZodTypeAny;
  filters: z.AnyZodObject;
  events: { created: string; updated: string };
  transitions?: { schema: ZodTypeAny; assert: (from: never, to: never) => void; event: string };
  deletable?: boolean;
  beforeCreate?: (input: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

/** Standard list/get/create/patch(/transitions/delete) routes for one resource (ADR-0009, ADR-0010, ADR-0022). */
export function crudRoutes<T extends { id: string; status?: string }>(o: CrudOptions<T>): FastifyPluginAsync {
  const base = `/v1/${o.resource}`;
  const read = requireScope(`${o.service}:read`);
  const write = requireScope(`${o.service}:write`);
  const Page = z.object({ cursor: z.string().optional(), limit: z.coerce.number().int().min(1).max(200).default(50) });
  return async (app) => {
    app.get(base, { preHandler: read }, async (req) => {
      const { cursor, limit, ...rest } = Page.merge(o.filters).parse(req.query);
      const page = await o.repo.list(rest, { limit, after: cursor ? decodeCursor(cursor) : undefined });
      return { items: page.rows, next_cursor: page.last ? encodeCursor(page.last) : null };
    });
    app.get<{ Params: { id: string } }>(`${base}/:id`, { preHandler: read }, async (req) => {
      const row = await o.repo.get(req.params.id);
      if (!row) throw notFound(o.resource, req.params.id);
      return row;
    });
    app.post(base, { preHandler: write }, async (req, reply) => {
      const key = req.headers["idempotency-key"];
      if (typeof key !== "string" || key.length < 8) throw problem(400, "idempotency_key_required", "Idempotency-Key header missing.");
      const prior = await o.repo.findByIdempotencyKey(key);
      if (prior) return reply.code(200).send(prior);
      let input = o.create.parse(req.body) as Record<string, unknown>;
      if (o.beforeCreate) input = await o.beforeCreate(input);
      const row = await o.repo.insert(input as never, key);
      await publish(o.events.created, { id: row.id, actor: req.principal.id });
      return reply.code(201).send(row);
    });
    app.patch<{ Params: { id: string } }>(`${base}/:id`, { preHandler: write }, async (req) => {
      const patch = o.patch.parse(req.body) as Record<string, unknown>;
      const row = await o.repo.update(req.params.id, patch as never);
      if (!row) throw notFound(o.resource, req.params.id);
      await publish(o.events.updated, { id: row.id, fields: Object.keys(patch), actor: req.principal.id });
      return row;
    });
    if (o.transitions) {
      const t = o.transitions;
      app.post<{ Params: { id: string } }>(`${base}/:id/transitions`, { preHandler: write }, async (req) => {
        const { to } = z.object({ to: t.schema }).parse(req.body) as { to: string };
        const row = await o.repo.get(req.params.id);
        if (!row) throw notFound(o.resource, req.params.id);
        t.assert(row.status as never, to as never);
        const next = await o.repo.setStatus(row.id, String(row.status), to);
        await publish(t.event, { id: row.id, from: row.status, to, actor: req.principal.id });
        return next;
      });
    }
    if (o.deletable) {
      app.delete<{ Params: { id: string } }>(`${base}/:id`, { preHandler: requireScope(`${o.service}:admin`) }, async (req, reply) => {
        if (!(await o.repo.softDelete(req.params.id))) throw notFound(o.resource, req.params.id);
        return reply.code(204).send();
      });
    }
  };
}
