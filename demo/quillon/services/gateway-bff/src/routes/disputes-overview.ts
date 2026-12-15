import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { disputes } from "../clients.js";

/**
 * Disputes overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/disputes-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [disputes, chargebacks] = await Promise.allSettled([
    disputes.get<{ items: unknown[] }>("/v1/disputes", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    disputes.get<{ items: unknown[] }>("/v1/chargebacks", { query: { profile_id: req.principal.profileId, limit: 3 }, headers: forward(req) }),
    ]);
    const sections = {
      disputes: settledValue(disputes)?.items ?? null,
      chargebacks: settledValue(chargebacks)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=15");
    return { view: "disputes-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
