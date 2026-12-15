import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4240),
  DATABASE_URL: z.string().default("postgres://ledger@localhost:5432/ledger"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  LOG_RETENTION_DAYS: z.coerce.number().int().default(30),
  DOWNSTREAM_TIMEOUT_MS: z.coerce.number().int().default(2500),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  logRetentionDays: env.LOG_RETENTION_DAYS,
  downstreamTimeoutMs: env.DOWNSTREAM_TIMEOUT_MS,
} as const;

export type Config = typeof config;
