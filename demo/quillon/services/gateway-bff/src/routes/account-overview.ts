import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { ledger, payments, statements } from "../clients.js";

/**
 * Account overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/account-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [balances, transfers, statements] = await Promise.allSettled([
    ledger.get<{ items: unknown[] }>("/v1/balances", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    payments.get<{ items: unknown[] }>("/v1/transfers", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    statements.get<{ items: unknown[] }>("/v1/statements", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    ]);
    const sections = {
      balances: settledValue(balances)?.items ?? null,
      transfers: settledValue(transfers)?.items ?? null,
      statements: settledValue(statements)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=30");
    return { view: "account-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
