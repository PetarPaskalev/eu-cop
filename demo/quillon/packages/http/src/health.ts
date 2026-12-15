import type { FastifyInstance } from "fastify";

type Check = () => Promise<unknown>;

export function registerHealth(app: FastifyInstance, o: { liveness: Check[]; readiness: Check[] }) {
  app.get("/health/live", async () => {
    await Promise.all(o.liveness.map((c) => c()));
    return { status: "ok" };
  });
  app.get("/health/ready", async (_req, reply) => {
    const results = await Promise.allSettled(o.readiness.map((c) => c()));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) return reply.code(503).send({ status: "degraded", failed });
    return { status: "ok" };
  });
}
