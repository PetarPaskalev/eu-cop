import type { FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { isProblem } from "@quillon/errors";

export function registerProblemHandler(app: FastifyInstance) {
  app.setErrorHandler((err, req, reply) => {
    if (isProblem(err)) return reply.code(err.status).type("application/problem+json").send(err.toJSON());
    if (err instanceof ZodError) {
      return reply.code(422).type("application/problem+json").send({
        type: "about:blank",
        title: "Unprocessable Content",
        status: 422,
        code: "validation_failed",
        errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    req.log.error({ err }, "unhandled error");
    return reply.code(500).type("application/problem+json").send({ type: "about:blank", title: "Internal Server Error", status: 500, code: "internal" });
  });
}
