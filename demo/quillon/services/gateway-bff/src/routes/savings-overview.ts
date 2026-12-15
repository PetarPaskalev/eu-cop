import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { savings } from "../clients.js";

/**
 * Savings overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/savings-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [goals, vaults, interestAccruals] = await Promise.allSettled([
    savings.get<{ items: unknown[] }>("/v1/goals", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    savings.get<{ items: unknown[] }>("/v1/vaults", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    savings.get<{ items: unknown[] }>("/v1/interest-accruals", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    ]);
    const sections = {
      goals: settledValue(goals)?.items ?? null,
      vaults: settledValue(vaults)?.items ?? null,
      interestAccruals: settledValue(interestAccruals)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=30");
    return { view: "savings-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
