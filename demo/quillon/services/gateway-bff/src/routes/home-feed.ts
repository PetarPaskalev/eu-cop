import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { accounts, cards, notifications, savings } from "../clients.js";

/**
 * Home feed for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/home-feed", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [profiles, goals, cards, deliveries] = await Promise.allSettled([
    accounts.get<{ items: unknown[] }>("/v1/profiles", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    savings.get<{ items: unknown[] }>("/v1/goals", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    cards.get<{ items: unknown[] }>("/v1/cards", { query: { profile_id: req.principal.profileId, limit: 20 }, headers: forward(req) }),
    notifications.get<{ items: unknown[] }>("/v1/deliveries", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    ]);
    const sections = {
      profiles: settledValue(profiles)?.items ?? null,
      goals: settledValue(goals)?.items ?? null,
      cards: settledValue(cards)?.items ?? null,
      deliveries: settledValue(deliveries)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=0");
    return { view: "home-feed", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
