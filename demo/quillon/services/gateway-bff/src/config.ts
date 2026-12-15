import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().default("postgres://gateway_bff@localhost:5432/gateway_bff"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  STATEMENT_BUCKET: z.string().default("quillon-gateway-bff-eu-central-1"),
  OUTBOX_POLL_MS: z.coerce.number().int().default(250),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  bucket: env.STATEMENT_BUCKET,
  outboxPollMs: env.OUTBOX_POLL_MS,
} as const;

export type Config = typeof config;
