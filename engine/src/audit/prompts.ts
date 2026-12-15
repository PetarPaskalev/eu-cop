// Versioned prompt files (Langfuse-style prompt management, our own): every trace records the version hash.
import { readdirSync, readFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import { createHash } from "node:crypto";
import { ENGINE_ROOT } from "../env.ts";

export interface Prompts {
  version: string;
  get(name: string): string;
  render(name: string, vars: Record<string, string>): string;
}

export function loadPrompts(dir = resolve(ENGINE_ROOT, "prompts")): Prompts {
  const files = new Map<string, string>();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
    files.set(basename(f, ".md"), readFileSync(resolve(dir, f), "utf8"));
  }
  const h = createHash("sha256");
  for (const [name, text] of files) h.update(name).update("\0").update(text).update("\0");
  const version = h.digest("hex").slice(0, 12);
  const get = (name: string): string => {
    const t = files.get(name);
    if (t === undefined) throw new Error(`no prompt "${name}" in ${dir}`);
    return t;
  };
  const render = (name: string, vars: Record<string, string>): string =>
    get(name).replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
  return { version, get, render };
}
