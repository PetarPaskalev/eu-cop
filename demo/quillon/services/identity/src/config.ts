import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4110),
  DATABASE_URL: z.string().default("postgres://identity@localhost:5432/identity"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  BUSINESS_TIMEZONE: z.string().default("Europe/Berlin"),
  LOG_RETENTION_DAYS: z.coerce.number().int().default(30),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  businessTimezone: env.BUSINESS_TIMEZONE,
  logRetentionDays: env.LOG_RETENTION_DAYS,
} as const;

export type Config = typeof config;
