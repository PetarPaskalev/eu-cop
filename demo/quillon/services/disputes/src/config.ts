import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4390),
  DATABASE_URL: z.string().default("postgres://disputes@localhost:5432/disputes"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  LOG_RETENTION_DAYS: z.coerce.number().int().default(30),
  BUSINESS_TIMEZONE: z.string().default("Europe/Berlin"),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  logRetentionDays: env.LOG_RETENTION_DAYS,
  businessTimezone: env.BUSINESS_TIMEZONE,
} as const;

export type Config = typeof config;
