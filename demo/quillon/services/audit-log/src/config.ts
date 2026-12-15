import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4320),
  DATABASE_URL: z.string().default("postgres://audit_log@localhost:5432/audit_log"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  IDEMPOTENCY_TTL_HOURS: z.coerce.number().int().default(24),
  PAGE_SIZE_MAX: z.coerce.number().int().min(10).max(500).default(200),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  idempotencyTtlHours: env.IDEMPOTENCY_TTL_HOURS,
  pageSizeMax: env.PAGE_SIZE_MAX,
} as const;

export type Config = typeof config;
