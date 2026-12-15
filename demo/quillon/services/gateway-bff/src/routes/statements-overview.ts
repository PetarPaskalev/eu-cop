import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { documents, statements } from "../clients.js";

/**
 * Statements overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/statements-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [statements, statementExports, documents] = await Promise.allSettled([
    statements.get<{ items: unknown[] }>("/v1/statements", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    statements.get<{ items: unknown[] }>("/v1/statement-exports", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    documents.get<{ items: unknown[] }>("/v1/documents", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    ]);
    const sections = {
      statements: settledValue(statements)?.items ?? null,
      statementExports: settledValue(statementExports)?.items ?? null,
      documents: settledValue(documents)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=0");
    return { view: "statements-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
