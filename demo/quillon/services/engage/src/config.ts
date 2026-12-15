import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4150),
  DATABASE_URL: z.string().default("postgres://engage@localhost:5432/engage"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  BUSINESS_TIMEZONE: z.string().default("Europe/Berlin"),
  IDEMPOTENCY_TTL_HOURS: z.coerce.number().int().default(24),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  businessTimezone: env.BUSINESS_TIMEZONE,
  idempotencyTtlHours: env.IDEMPOTENCY_TTL_HOURS,
} as const;

export type Config = typeof config;
