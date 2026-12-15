import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().int().default(4250),
  DATABASE_URL: z.string().default("postgres://statements@localhost:5432/statements"),
  KAFKA_BROKERS: z.string().default("localhost:9092"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  AWS_REGION: z.literal("eu-central-1").default("eu-central-1"),
  OUTBOX_POLL_MS: z.coerce.number().int().default(250),
  READ_REPLICA_URL: z.string().optional(),
});

const env = Env.parse(process.env);

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  kafkaBrokers: env.KAFKA_BROKERS.split(","),
  logLevel: env.LOG_LEVEL,
  region: env.AWS_REGION,
  outboxPollMs: env.OUTBOX_POLL_MS,
  readReplicaUrl: env.READ_REPLICA_URL,
} as const;

export type Config = typeof config;
