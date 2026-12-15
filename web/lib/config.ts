/** Where the EU Cop engine runs. The backend session owns it (engine/, Hono). */
export const ENGINE_URL = process.env.NEXT_PUBLIC_ENGINE_URL ?? "http://localhost:8787";

/**
 * Sample data until the engine's endpoints exist. Set NEXT_PUBLIC_USE_MOCKS=0 to call the engine.
 * Every screen shows a "sample data" banner while this is on.
 */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== "0";

/** Engine endpoints that exist today. Everything else stays on sample data even when USE_MOCKS is off. */
const LIVE = [
  /^\/api\/audits(\/[^/]+)?(\/(revisions|profile|events|reviews|findings\/[^/]+\/review|export\/.+))?(\?.*)?$/,
  /^\/api\/files\//,
  /^\/api\/corpus/,
  /^\/api\/health/,
  /^\/api\/eval\//,
  /^\/api\/traces/,
  /^\/api\/annotations/,
];

export function isLive(path: string) {
  return !USE_MOCKS && LIVE.some((r) => r.test(path));
}

/** The public source repository. */
export const REPO_URL = "https://github.com/PetarPaskalev/eu-cop";

/** POST /api/audits/:id/chat is live on the engine (AI SDK 7 UI message stream). */
export const CHAT_LIVE = true;
