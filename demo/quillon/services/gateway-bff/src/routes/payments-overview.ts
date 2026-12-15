import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { payments } from "../clients.js";

/**
 * Payments overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/payments-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [transfers, standingOrders, beneficiaries] = await Promise.allSettled([
    payments.get<{ items: unknown[] }>("/v1/transfers", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    payments.get<{ items: unknown[] }>("/v1/standing-orders", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    payments.get<{ items: unknown[] }>("/v1/beneficiaries", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    ]);
    const sections = {
      transfers: settledValue(transfers)?.items ?? null,
      standingOrders: settledValue(standingOrders)?.items ?? null,
      beneficiaries: settledValue(beneficiaries)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=15");
    return { view: "payments-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
