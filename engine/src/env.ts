import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

export const ENGINE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const REPO_ROOT = resolve(ENGINE_ROOT, "..");

export interface Env {
  SUBQ_API_KEY: string;
  SUBQ_BASE_URL: string;
  WEB_ORIGIN: string;
  DB_PATH: string;
}

let loaded = false;

/** Reads /Users/…/subq/.env.local once (real env vars win), then returns the engine config. */
export function loadEnv(): Env {
  if (!loaded) {
    const file = resolve(REPO_ROOT, ".env.local");
    if (existsSync(file)) {
      const before = { ...process.env };
      process.loadEnvFile(file);
      for (const [k, v] of Object.entries(before)) process.env[k] = v; // real env wins
    }
    loaded = true;
  }
  return {
    SUBQ_API_KEY: process.env.SUBQ_API_KEY ?? "",
    SUBQ_BASE_URL: process.env.SUBQ_BASE_URL ?? "https://api.subq.ai/v1",
    WEB_ORIGIN: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    DB_PATH: process.env.DB_PATH ?? resolve(ENGINE_ROOT, "data/eu-cop.db"),
  };
}
