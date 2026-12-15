import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4140),
  DATABASE_URL: z.string().default("postgres://billing@localhost:5432/billing"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  IDEMPOTENCY_TTL_HOURS: z.coerce.number().int().default(24),
  STATEMENT_BUCKET: z.string().default("quillon-billing-eu-central-1"),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  idempotencyTtlHours: env.IDEMPOTENCY_TTL_HOURS,
  bucket: env.STATEMENT_BUCKET,
} as const;

export type Config = typeof config;
