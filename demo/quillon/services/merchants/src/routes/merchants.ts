import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { requireScope } from "@quillon/auth";
import { notFound } from "@quillon/errors";
import { decodeCursor } from "@quillon/http";
import { publisher, type Publisher } from "@quillon/events";
import { systemClock, type Clock } from "@quillon/dates";
import { MerchantCreate, MerchantPatch, type Merchant, MerchantStatus, assertTransition } from "../domain/merchant.js";
import { merchantRepo } from "../repo/merchant.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
const Filters = z.object({
  status: z.enum(["unverified", "verified", "merged"]).optional(),
  created_at_from: z.string().datetime({ offset: true }).optional(),
  created_at_to: z.string().datetime({ offset: true }).optional(),
  page_size: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
});

export class MerchantController {
  constructor(
    private readonly repo: typeof merchantRepo = merchantRepo,
    private readonly events: Publisher = publisher,
    private readonly clock: Clock = systemClock,
  ) {}

  async list(raw: unknown) {
    const f = Filters.parse(raw);
    const { page_size, cursor, ...where } = f;
    return this.repo.list(where, { limit: page_size, after: cursor ? decodeCursor(cursor) : undefined });
  }

  async require(id: string): Promise<Merchant> {
    const row = await this.repo.get(id);
    if (!row) throw notFound("merchant", id);
    return row;
  }

  async create(body: unknown, idempotencyKey: string | undefined, actorId: string) {
    if (idempotencyKey) {
      const prior = await this.repo.findByIdempotencyKey(idempotencyKey);
      if (prior) return { row: prior, replayed: true };
    }
    const input = MerchantCreate.parse(body);
    const row = await this.repo.insert(input, idempotencyKey ?? null);
    await this.events.publish("merchants.merchant.created", { id: row.id, actor: actorId });
    return { row, replayed: false };
  }

  async update(id: string, body: unknown, actorId: string) {
    await this.require(id);
    const patch = MerchantPatch.parse(body);
    const row = await this.repo.update(id, patch);
    await this.events.publish("merchants.merchant.updated", { id, fields: Object.keys(patch), actor: actorId });
    return row;
  }
  async transition(id: string, to: MerchantStatus, actorId: string) {
    const current = await this.require(id);
    assertTransition(current.status, to);
    const next = await this.repo.setStatus(id, current.status, to);
    await this.events.publish("merchants.merchant.status_changed", { id, from: current.status, to, actor: actorId, at: this.clock.now().toISOString() });
    return next;
  }
}

const plugin: FastifyPluginAsync = async (app) => {
  const ctl = new MerchantController();
  app.get("/v1/merchants", { preHandler: requireScope("merchants:read") }, (req) => ctl.list(req.query));
  app.get<{ Params: { id: string } }>("/v1/merchants/:id", { preHandler: requireScope("merchants:read") }, (req) => ctl.require(req.params.id));
  app.post("/v1/merchants", { preHandler: requireScope("merchants:write") }, async (req, reply) => {
    const { row, replayed } = await ctl.create(req.body, req.headers["idempotency-key"] as string | undefined, req.principal.id);
    return reply.code(replayed ? 200 : 201).send(row);
  });
  app.patch<{ Params: { id: string } }>("/v1/merchants/:id", { preHandler: requireScope("merchants:write") }, (req) =>
    ctl.update(req.params.id, req.body, req.principal.id),
  );
  app.post<{ Params: { id: string }; Body: { to: string } }>("/v1/merchants/:id/transitions", { preHandler: requireScope("merchants:write") }, (req) =>
    ctl.transition(req.params.id, MerchantStatus.parse(req.body.to), req.principal.id),
  );
};

export default plugin;
