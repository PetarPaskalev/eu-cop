import type { Hono } from "hono";
import { existsSync } from "node:fs";
import { getAudit } from "../store/audits.ts";
import { packRepo, type Pack } from "../pack/pack.ts";
import { loadPrompts } from "../audit/prompts.ts";
import { handleChat } from "./agent.ts";
import type { ExtensionDeps } from "../server/extensions.ts";

export function registerChatRoutes(app: Hono, d: ExtensionDeps): void {
  const packs = new Map<string, Pack>();
  app.post("/api/audits/:id/chat", async (c) => {
    const audit = getAudit(d.db, c.req.param("id"));
    if (!audit) return c.json({ error: "not found" }, 404);
    if (!audit.profile) return c.json({ error: "the audit has not finished stage 1 yet" }, 409);
    const dir = d.sourceDir(audit);
    if (!existsSync(dir)) return c.json({ error: "the audited source is no longer available" }, 410);
    const key = `${audit.id}:${audit.cache_key}`;
    let pack = packs.get(key);
    if (!pack) {
      pack = packRepo(dir, { exclude: audit.source.exclude });
      packs.set(key, pack);
    }
    const body = (await c.req.json().catch(() => null)) as { messages?: unknown } | null;
    if (!body || !Array.isArray(body.messages)) return c.json({ error: "body must be {messages: UIMessage[]}" }, 400);
    return handleChat({ messages: body.messages as never }, { db: d.db, corpus: d.corpus, gateway: d.gateway, runner: d.runner, audit, pack, prompts: loadPrompts() }, c.req.raw.signal);
  });
}
