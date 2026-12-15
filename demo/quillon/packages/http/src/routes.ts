import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { requireScope } from "@quillon/auth";
import { publish } from "@quillon/events";
import { problem } from "@quillon/errors";

export interface HandlerCtx<P = Record<string, string>> {
  params: P;
  query: unknown;
  body: unknown;
  headers: FastifyRequest["headers"];
  header(name: string, value: string): void;
  status(code: number): void;
  emit(topic: string, payload: Record<string, unknown>): void;
  requireIdempotencyKey(): string;
  replay<T>(row: T): T;
}

export type Handler<P = Record<string, string>> = (ctx: HandlerCtx<P>) => Promise<unknown>;

interface RouteDef {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  url: string;
  scope: string;
  handler: Handler<never>;
}

export function defineRoutes(service: string, routes: RouteDef[]): FastifyPluginAsync {
  return async (app) => {
    for (const r of routes) {
      app.route({
        method: r.method,
        url: r.url,
        preHandler: requireScope(r.scope),
        handler: async (req: FastifyRequest, reply: FastifyReply) => {
          const events: Array<[string, Record<string, unknown>]> = [];
          const ctx: HandlerCtx<never> = {
            params: req.params as never,
            query: req.query,
            body: req.body,
            headers: req.headers,
            header: (n, v) => void reply.header(n, v),
            status: (c) => void reply.code(c),
            emit: (t, p) => void events.push([t, { ...p, actor: req.principal.id, service }]),
            requireIdempotencyKey: () => {
              const k = req.headers["idempotency-key"];
              if (typeof k !== "string" || k.length < 8) throw problem(400, "idempotency_key_required", "Idempotency-Key header missing.");
              return k;
            },
            replay: (row) => {
              reply.code(200).header("idempotent-replayed", "true");
              return row;
            },
          };
          const out = await r.handler(ctx);
          for (const [t, p] of events) await publish(t, p);
          return out;
        },
      });
    }
  };
}
