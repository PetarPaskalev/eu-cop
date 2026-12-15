import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { problem, notFound } from "@quillon/errors";
import { requireScope } from "@quillon/auth";
import { decodeCursor, encodeCursor } from "@quillon/http";
import { publish } from "@quillon/events";
import { NotificationSettingCreate, NotificationSettingPatch } from "../domain/notification-setting.js";
import { notificationSettingRepo } from "../repo/notification-setting.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
const ListQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  profile_id: z.string().uuid().optional(),
  channel: z.enum(["push", "email", "in_app"]).optional(),
});

const routes: FastifyPluginAsync = async (app) => {
  app.get("/v1/notification-settings", { preHandler: requireScope("accounts:read") }, async (req) => {
    const q = ListQuery.parse(req.query);
    const page = await notificationSettingRepo.list({ profile_id: q.profile_id, channel: q.channel }, { after: q.cursor ? decodeCursor(q.cursor) : undefined, limit: q.limit });
    return { items: page.rows, next_cursor: page.last ? encodeCursor(page.last) : null };
  });

  app.get<{ Params: { id: string } }>("/v1/notification-settings/:id", { preHandler: requireScope("accounts:read") }, async (req) => {
    const row = await notificationSettingRepo.get(req.params.id);
    if (!row) throw notFound("notification-setting", req.params.id);
    return row;
  });

  app.post("/v1/notification-settings", { preHandler: requireScope("accounts:write") }, async (req, reply) => {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) {
      throw problem(400, "idempotency_key_required", "Send an Idempotency-Key header with at least 8 characters.");
    }
    const existing = await notificationSettingRepo.findByIdempotencyKey(key);
    if (existing) return reply.code(200).send(existing);
    const body = NotificationSettingCreate.parse(req.body);
    const row = await notificationSettingRepo.insert(body, key);
    await publish("accounts.notification_setting.created", { id: row.id, actor: req.principal.id });
    return reply.code(201).send(row);
  });

  app.patch<{ Params: { id: string } }>("/v1/notification-settings/:id", { preHandler: requireScope("accounts:write") }, async (req) => {
    const patch = NotificationSettingPatch.parse(req.body);
    if (Object.keys(patch).length === 0) throw problem(422, "empty_patch", "Nothing to update.");
    const row = await notificationSettingRepo.update(req.params.id, patch);
    if (!row) throw notFound("notification-setting", req.params.id);
    await publish("accounts.notification_setting.updated", { id: row.id, fields: Object.keys(patch), actor: req.principal.id });
    return row;
  });
  app.delete<{ Params: { id: string } }>("/v1/notification-settings/:id", { preHandler: requireScope("accounts:admin") }, async (req, reply) => {
    const removed = await notificationSettingRepo.softDelete(req.params.id);
    if (!removed) throw notFound("notification-setting", req.params.id);
    await publish("accounts.notification_setting.deleted", { id: req.params.id, actor: req.principal.id });
    return reply.code(204).send();
  });
};

export default routes;
