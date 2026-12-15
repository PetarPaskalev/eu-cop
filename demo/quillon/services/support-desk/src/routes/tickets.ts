import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { requireScope } from "@quillon/auth";
import { notFound } from "@quillon/errors";
import { decodeCursor } from "@quillon/http";
import { publisher, type Publisher } from "@quillon/events";
import { systemClock, type Clock } from "@quillon/dates";
import { TicketCreate, TicketPatch, type Ticket, TicketStatus, assertTransition } from "../domain/ticket.js";
import { ticketRepo } from "../repo/ticket.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
const Filters = z.object({
  requester_profile_id: z.string().uuid().optional(),
  channel: z.enum(["app", "email", "phone"]).optional(),
  status: z.enum(["new", "open", "pending", "solved", "closed"]).optional(),
  created_at_from: z.string().datetime({ offset: true }).optional(),
  created_at_to: z.string().datetime({ offset: true }).optional(),
  page_size: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
});

export class TicketController {
  constructor(
    private readonly repo: typeof ticketRepo = ticketRepo,
    private readonly events: Publisher = publisher,
    private readonly clock: Clock = systemClock,
  ) {}

  async list(raw: unknown) {
    const f = Filters.parse(raw);
    const { page_size, cursor, ...where } = f;
    return this.repo.list(where, { limit: page_size, after: cursor ? decodeCursor(cursor) : undefined });
  }

  async require(id: string): Promise<Ticket> {
    const row = await this.repo.get(id);
    if (!row) throw notFound("ticket", id);
    return row;
  }

  async create(body: unknown, idempotencyKey: string | undefined, actorId: string) {
    if (idempotencyKey) {
      const prior = await this.repo.findByIdempotencyKey(idempotencyKey);
      if (prior) return { row: prior, replayed: true };
    }
    const input = TicketCreate.parse(body);
    const row = await this.repo.insert(input, idempotencyKey ?? null);
    await this.events.publish("support_desk.ticket.created", { id: row.id, actor: actorId });
    return { row, replayed: false };
  }

  async update(id: string, body: unknown, actorId: string) {
    await this.require(id);
    const patch = TicketPatch.parse(body);
    const row = await this.repo.update(id, patch);
    await this.events.publish("support_desk.ticket.updated", { id, fields: Object.keys(patch), actor: actorId });
    return row;
  }
  async transition(id: string, to: TicketStatus, actorId: string) {
    const current = await this.require(id);
    assertTransition(current.status, to);
    const next = await this.repo.setStatus(id, current.status, to);
    await this.events.publish("support_desk.ticket.status_changed", { id, from: current.status, to, actor: actorId, at: this.clock.now().toISOString() });
    return next;
  }
}

const plugin: FastifyPluginAsync = async (app) => {
  const ctl = new TicketController();
  app.get("/v1/tickets", { preHandler: requireScope("support-desk:read") }, (req) => ctl.list(req.query));
  app.get<{ Params: { id: string } }>("/v1/tickets/:id", { preHandler: requireScope("support-desk:read") }, (req) => ctl.require(req.params.id));
  app.post("/v1/tickets", { preHandler: requireScope("support-desk:write") }, async (req, reply) => {
    const { row, replayed } = await ctl.create(req.body, req.headers["idempotency-key"] as string | undefined, req.principal.id);
    return reply.code(replayed ? 200 : 201).send(row);
  });
  app.patch<{ Params: { id: string } }>("/v1/tickets/:id", { preHandler: requireScope("support-desk:write") }, (req) =>
    ctl.update(req.params.id, req.body, req.principal.id),
  );
  app.post<{ Params: { id: string }; Body: { to: string } }>("/v1/tickets/:id/transitions", { preHandler: requireScope("support-desk:write") }, (req) =>
    ctl.transition(req.params.id, TicketStatus.parse(req.body.to), req.principal.id),
  );
};

export default plugin;
