import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { claims, insurancePolicies } from "../clients.js";

/**
 * Insurance overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/insurance-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [policies, coverages, claims] = await Promise.allSettled([
    insurancePolicies.get<{ items: unknown[] }>("/v1/policies", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    insurancePolicies.get<{ items: unknown[] }>("/v1/coverages", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    claims.get<{ items: unknown[] }>("/v1/claims", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    ]);
    const sections = {
      policies: settledValue(policies)?.items ?? null,
      coverages: settledValue(coverages)?.items ?? null,
      claims: settledValue(claims)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=30");
    return { view: "insurance-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
