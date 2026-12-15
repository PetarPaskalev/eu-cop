import type { FastifyPluginAsync } from "fastify";
import { requireScope } from "@quillon/auth";
import { forward, settledValue } from "@quillon/http";
import { accounts } from "../clients.js";

/**
 * Settings overview for web and mobile. Downstream failures degrade to empty sections instead of failing the screen;
 * the `partial` flag tells the client to show a retry hint.
 */
const routes: FastifyPluginAsync = async (app) => {
  app.get("/bff/v1/settings-overview", { preHandler: requireScope("app:read") }, async (req, reply) => {
    const [devices, sessions, notificationSettings] = await Promise.allSettled([
    accounts.get<{ items: unknown[] }>("/v1/devices", { query: { profile_id: req.principal.profileId, limit: 5 }, headers: forward(req) }),
    accounts.get<{ items: unknown[] }>("/v1/sessions", { query: { profile_id: req.principal.profileId, limit: 10 }, headers: forward(req) }),
    accounts.get<{ items: unknown[] }>("/v1/notification-settings", { query: { profile_id: req.principal.profileId, limit: 3 }, headers: forward(req) }),
    ]);
    const sections = {
      devices: settledValue(devices)?.items ?? null,
      sessions: settledValue(sessions)?.items ?? null,
      notificationSettings: settledValue(notificationSettings)?.items ?? null,
    };
    const partial = Object.values(sections).some((v) => v === null);
    reply.header("cache-control", "private, max-age=30");
    return { view: "settings-overview", partial, generated_at: new Date().toISOString(), sections };
  });
};

export default routes;
