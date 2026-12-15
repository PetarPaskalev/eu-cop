import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { problem, notFound } from "@quillon/errors";
import { requireScope } from "@quillon/auth";
import { decodeCursor, encodeCursor } from "@quillon/http";
import { publish } from "@quillon/events";
import { CategoryRuleCreate, CategoryRulePatch, CategoryRuleStatus, assertTransition } from "../domain/category-rule.js";
import { categoryRuleRepo } from "../repo/category-rule.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
const ListQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  profile_id: z.string().uuid().optional(),
  category_id: z.string().uuid().optional(),
  match_field: z.enum(["merchant", "description", "iban"]).optional(),
  status: z.enum(["active", "disabled"]).optional(),
});

const TransitionBody = z.object({ to: CategoryRuleStatus, reason: z.string().max(500).optional() });

const routes: FastifyPluginAsync = async (app) => {
  app.get("/v1/category-rules", { preHandler: requireScope("budgeting:read") }, async (req) => {
    const q = ListQuery.parse(req.query);
    const page = await categoryRuleRepo.list({ profile_id: q.profile_id, category_id: q.category_id, match_field: q.match_field, status: q.status }, { after: q.cursor ? decodeCursor(q.cursor) : undefined, limit: q.limit });
    return { items: page.rows, next_cursor: page.last ? encodeCursor(page.last) : null };
  });

  app.get<{ Params: { id: string } }>("/v1/category-rules/:id", { preHandler: requireScope("budgeting:read") }, async (req) => {
    const row = await categoryRuleRepo.get(req.params.id);
    if (!row) throw notFound("category-rule", req.params.id);
    return row;
  });

  app.post("/v1/category-rules", { preHandler: requireScope("budgeting:write") }, async (req, reply) => {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) {
      throw problem(400, "idempotency_key_required", "Send an Idempotency-Key header with at least 8 characters.");
    }
    const existing = await categoryRuleRepo.findByIdempotencyKey(key);
    if (existing) return reply.code(200).send(existing);
    const body = CategoryRuleCreate.parse(req.body);
    const row = await categoryRuleRepo.insert(body, key);
    await publish("budgeting.category_rule.created", { id: row.id, actor: req.principal.id });
    return reply.code(201).send(row);
  });

  app.patch<{ Params: { id: string } }>("/v1/category-rules/:id", { preHandler: requireScope("budgeting:write") }, async (req) => {
    const patch = CategoryRulePatch.parse(req.body);
    if (Object.keys(patch).length === 0) throw problem(422, "empty_patch", "Nothing to update.");
    const row = await categoryRuleRepo.update(req.params.id, patch);
    if (!row) throw notFound("category-rule", req.params.id);
    await publish("budgeting.category_rule.updated", { id: row.id, fields: Object.keys(patch), actor: req.principal.id });
    return row;
  });
  app.post<{ Params: { id: string } }>(
    "/v1/category-rules/:id/transitions",
    { preHandler: requireScope("budgeting:write") },
    async (req) => {
      const { to, reason } = TransitionBody.parse(req.body);
      const current = await categoryRuleRepo.get(req.params.id);
      if (!current) throw notFound("category-rule", req.params.id);
      assertTransition(current.status, to);
      const row = await categoryRuleRepo.setStatus(req.params.id, current.status, to);
      await publish("budgeting.category_rule.status_changed", { id: row.id, from: current.status, to, reason: reason ?? null, actor: req.principal.id });
      return row;
    },
  );
  app.delete<{ Params: { id: string } }>("/v1/category-rules/:id", { preHandler: requireScope("budgeting:admin") }, async (req, reply) => {
    const removed = await categoryRuleRepo.softDelete(req.params.id);
    if (!removed) throw notFound("category-rule", req.params.id);
    await publish("budgeting.category_rule.deleted", { id: req.params.id, actor: req.principal.id });
    return reply.code(204).send();
  });
};

export default routes;
