import pino, { type Logger, type LoggerOptions } from "pino";

const REDACT = [
  "req.headers.authorization",
  "req.headers['idempotency-key']",
  "*.iban",
  "*.debtor_iban",
  "*.holder_name",
  "*.token_ref",
  "*.password",
];

export interface CreateLoggerOptions {
  service: string;
  level?: LoggerOptions["level"];
  base?: Record<string, unknown>;
}

export function createLogger(o: CreateLoggerOptions): Logger {
  return pino({
    level: o.level ?? process.env.LOG_LEVEL ?? "info",
    base: { service: o.service, env: process.env.QUILLON_ENV ?? "local", ...o.base },
    redact: { paths: REDACT, censor: "[redacted]" },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label) => ({ level: label }),
    },
  });
}

export type { Logger };
