import Fastify from "fastify";
import autoload from "@fastify/autoload";
import { fileURLToPath } from "node:url";
import { createLogger } from "@quillon/logger";
import { registerHealth, registerProblemHandler, requestContext } from "@quillon/http";
import { initTracing } from "@quillon/observability";
import { db } from "@quillon/db";
import { startOutboxRelay } from "@quillon/events";
import { kafka } from "@quillon/queue";
import { config } from "./config.js";

initTracing({ service: "insurance-policies", version: process.env.GIT_SHA ?? "dev" });
const log = createLogger({ service: "insurance-policies", level: config.logLevel });

export async function buildApp() {
  const app = Fastify({
    loggerInstance: log,
    trustProxy: true,
    bodyLimit: 1_048_576,
    requestIdHeader: "x-request-id",
    genReqId: requestContext.newRequestId,
  });
  registerProblemHandler(app);
  registerHealth(app, {
    liveness: [],
    readiness: [() => db.ping(), () => kafka.ping()],
  });
  // Route files in src/routes are picked up automatically.
  await app.register(autoload, {
    dir: fileURLToPath(new URL("./routes", import.meta.url)),
    forceESM: true,
    ignorePattern: /\.(test|spec)\./,
  });
  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = await buildApp();
  startOutboxRelay({ db, topicPrefix: "insurance-policies" });
  process.on("SIGTERM", () => void app.close().then(() => db.end()));
  await app.listen({ host: "0.0.0.0", port: config.port });
}
