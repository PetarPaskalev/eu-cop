import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { referrals, rewards } from "../clients.js";

/**
 * Rewards overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/rewards-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [redemptions, tiers, referralCodes] = await Promise.allSettled([
    rewards.get<{ items: unknown[] }>("/v1/redemptions", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    rewards.get<{ items: unknown[] }>("/v1/tiers", { query: { profile_id: req.principal.profileId, limit: 3 }, headers: forward(req) }),
    referrals.get<{ items: unknown[] }>("/v1/referral-codes", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    ]);
    const sections = {
      redemptions: settledValue(redemptions)?.items ?? null,
      tiers: settledValue(tiers)?.items ?? null,
      referralCodes: settledValue(referralCodes)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=15");
    return { view: "rewards-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
