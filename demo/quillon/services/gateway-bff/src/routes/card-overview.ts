import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { cards } from "../clients.js";

/**
 * Card overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/card-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [cards, cardControls, cardOrders] = await Promise.allSettled([
    cards.get<{ items: unknown[] }>("/v1/cards", { query: { profile_id: req.principal.profileId, limit: 3 }, headers: forward(req) }),
    cards.get<{ items: unknown[] }>("/v1/card-controls", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    cards.get<{ items: unknown[] }>("/v1/card-orders", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    ]);
    const sections = {
      cards: settledValue(cards)?.items ?? null,
      cardControls: settledValue(cardControls)?.items ?? null,
      cardOrders: settledValue(cardOrders)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=15");
    return { view: "card-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
