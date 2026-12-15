import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4220),
  DATABASE_URL: z.string().default("postgres://payments@localhost:5432/payments"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  STATEMENT_BUCKET: z.string().default("quillon-payments-eu-central-1"),
  BUSINESS_TIMEZONE: z.string().default("Europe/Berlin"),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  bucket: env.STATEMENT_BUCKET,
  businessTimezone: env.BUSINESS_TIMEZONE,
} as const;

export type Config = typeof config;
